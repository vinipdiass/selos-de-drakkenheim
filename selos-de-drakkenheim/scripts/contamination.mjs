import {ID, assert, escapeHTML} from "./core.mjs";
import {owns, primaryGM} from "./catalog.mjs";
import {serialize} from "./service.mjs";

export const CONTAMINATION_ICON = "icons/magic/unholy/hand-fire-skeleton-pink.webp";
export const CONTAMINATION_SYMPTOMS = [
  "Nenhum sintoma adicional.",
  "Recupera metade dos Pontos de Vida ao gastar Dados de Vida em um Descanso Curto, arredondando para baixo.",
  "Não recupera Pontos de Vida ao terminar um Descanso Longo.",
  "Enfraquecido. Desvantagem em ataques, testes de atributo, perícias e testes de resistência que usam Força.",
  "Perturbado. Aplique os efeitos desta condição manualmente.",
  "Transformação Monstruosa!"
];

const shortRests = new WeakMap();
const restIds = new WeakMap();
const halvedHitDice = new WeakSet();
const pendingSynchronizations = new WeakSet();
const pendingCommands = new Map();
let installed = false;

export function contaminationLevel(actor) {
  const value = Number(actor.getFlag(ID, "contamination") ?? 0);
  return Number.isFinite(value) ? Math.min(6, Math.max(0, Math.trunc(value))) : 0;
}

function infectionLevel(effect) {
  return effect.getFlag(ID, "infectionLevel");
}

function infectionData(level, actor) {
  return {
    name: `Infecção ${level}`,
    img: CONTAMINATION_ICON,
    origin: actor.uuid,
    description: `<p><strong>Contaminação — nível ${level}.</strong></p><p>${CONTAMINATION_SYMPTOMS[level - 1]}</p><p>Os sintomas são cumulativos. Reduza o nível de Contaminação para remover este sintoma.</p>`,
    disabled: false,
    transfer: false,
    duration: {},
    statuses: [],
    changes: [],
    flags: {[ID]: {infectionLevel: level}}
  };
}

export async function synchronizeInfections(actor) {
  assert(owns(actor), "Você precisa controlar este personagem.");
  const level = contaminationLevel(actor);
  const effects = actor.effects?.filter(effect => infectionLevel(effect) !== undefined) ?? [];
  const retained = new Map();
  const remove = [];
  const update = [];
  const create = [];

  for (const effect of effects) {
    const tier = infectionLevel(effect);
    if (!Number.isInteger(tier) || tier < 1 || tier > level || retained.has(tier)) {
      remove.push(effect.id);
      continue;
    }
    retained.set(tier, effect);
    const expected = infectionData(tier, actor);
    if (effect.name !== expected.name || effect.img !== expected.img || effect.description !== expected.description || effect.disabled
      || effect.transfer || effect.isTemporary || effect.changes?.length || effect.statuses?.size) {
      update.push({_id: effect.id, ...expected});
    }
  }
  for (let tier = 1; tier <= level; tier++) {
    if (!retained.has(tier)) create.push(infectionData(tier, actor));
  }
  // Foundry adds parentUuid to these options, so each document operation needs its own object.
  if (remove.length) await actor.deleteEmbeddedDocuments("ActiveEffect", remove, {selosContamination: true});
  if (update.length) await actor.updateEmbeddedDocuments("ActiveEffect", update, {selosContamination: true});
  if (create.length) await actor.createEmbeddedDocuments("ActiveEffect", create, {selosContamination: true});
}

async function synchronizeSafely(actor) {
  try {
    await synchronizeInfections(actor);
  } catch (error) {
    console.error(`${ID} | Falha ao sincronizar infecções`, error);
    ui.notifications.warn("O nível de Contaminação foi salvo. Reabra a ficha para tentar atualizar os efeitos de Infecção.");
  }
}

async function publicRoll(roll, actor, flavor, kind) {
  await roll.toMessage({
    speaker: ChatMessage.getSpeaker({actor}),
    flavor,
    whisper: [],
    blind: false,
    flags: {[ID]: {kind, actorUuid: actor.uuid}}
  }, {rollMode: "publicroll"});
}

async function announceMutation(actor, level, roll) {
  const mutation = roll.total <= level;
  const outcome = mutation ? "Adquire uma mutação!" : "Nenhuma mutação adquirida.";
  await publicRoll(roll, actor,
    `<h3>Teste de mutação</h3><p><strong>${escapeHTML(actor.name)}</strong> adquiriu Infecção ${level}.</p><p>1d6 = <strong>${roll.total}</strong>. Uma mutação ocorre com resultado igual ou inferior a ${level}.</p><p><strong>${outcome}</strong></p>`,
    "contamination-mutation");
}

async function commitLevel(actor, nextLevel, extraChanges = {}) {
  const previousLevel = contaminationLevel(actor);
  const mutations = [];
  for (let level = previousLevel + 1; level <= nextLevel; level++) {
    const roll = await new Roll("1d6").evaluate();
    mutations.push({level, roll});
  }
  await actor.update({[`flags.${ID}.contamination`]: nextLevel, ...extraChanges}, {selosContamination: true});
  await synchronizeSafely(actor);
  return {previousLevel, level: nextLevel, mutations};
}

async function announceChange(actor, result) {
  try {
    for (const mutation of result.mutations) await announceMutation(actor, mutation.level, mutation.roll);
    if (result.level === 6 && result.previousLevel < 6) {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({actor}),
        content: `<h3>Transformação Monstruosa!</h3><p><strong>${escapeHTML(actor.name)}</strong> chegou ao nível 6 de Contaminação e sofre uma Transformação Monstruosa.</p>`,
        whisper: [],
        flags: {[ID]: {kind: "contamination-transformation", actorUuid: actor.uuid}}
      });
    } else if (result.level < result.previousLevel) {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({actor}),
        content: `<p><strong>${escapeHTML(actor.name)}</strong> reduziu sua Contaminação de ${result.previousLevel} para ${result.level}.</p>`,
        whisper: [],
        flags: {[ID]: {kind: "contamination-reduction", actorUuid: actor.uuid}}
      });
    }
  } catch (error) {
    console.error(`${ID} | Contaminação salva; falha no anúncio`, error);
    ui.notifications.warn("A Contaminação foi salva, mas o anúncio no chat falhou.");
  }
}

function applyContaminationChange(actor, delta, commandId) {
  return serialize(async () => {
    assert(owns(actor), "Você precisa controlar este personagem.");
    assert(Number.isInteger(delta), "Informe um número inteiro de níveis de Contaminação.");
    const previous = commandId ? actor.getFlag(ID, "contaminationCommands")?.[commandId] : null;
    if (previous) {
      await synchronizeSafely(actor);
      return previous;
    }
    const previousLevel = contaminationLevel(actor);
    const nextLevel = Math.min(6, Math.max(0, previousLevel + delta));
    const receipt = commandId ? {
      [`flags.${ID}.contaminationCommands.${commandId}`]: {previousLevel, level: nextLevel}
    } : {};
    if (previousLevel === nextLevel) {
      if (commandId) await actor.update(receipt, {selosContamination: true});
      await synchronizeSafely(actor);
      return {previousLevel, level: nextLevel, mutations: []};
    }
    const result = await commitLevel(actor, nextLevel, receipt);
    await announceChange(actor, result);
    return result;
  });
}

function restIdentifier(result, config) {
  const messageId = result.message?.uuid ?? result.message?.id;
  if (messageId) return messageId;
  if (config.selosContaminationRestId) return config.selosContaminationRestId;
  if (!restIds.has(result)) restIds.set(result, foundry.utils.randomID());
  return restIds.get(result);
}

function applyContaminationRest(actor, result, config = {}) {
  if ((config.type ?? result.type) !== "long" || !owns(actor)) return Promise.resolve();
  return serialize(async () => {
    const level = contaminationLevel(actor);
    if (!level) return;
    const id = restIdentifier(result, config);
    const previous = actor.getFlag(ID, "contaminationLastRest");
    if (previous?.id === id) return previous;
    const roll = await new Roll("1d20").evaluate();
    const nextLevel = roll.total === 1 ? Math.min(6, level + 1) : level;
    const change = await commitLevel(actor, nextLevel, {
      [`flags.${ID}.contaminationLastRest`]: {id, total: roll.total, previousLevel: level, level: nextLevel}
    });
    const outcome = nextLevel > level
      ? `Ganha um nível de Contaminação e chega a Infecção ${nextLevel}.`
      : level === 6 && roll.total === 1
        ? "Já está no nível 6. Transformação Monstruosa!"
        : "A Contaminação permanece no mesmo nível.";
    try {
      await publicRoll(roll, actor,
        `<h3>Contaminação no Descanso Longo</h3><p><strong>${escapeHTML(actor.name)}</strong> rolou 1d20 = <strong>${roll.total}</strong>.</p><p>${outcome}</p>`,
        "contamination-rest");
    } catch (error) {
      console.error(`${ID} | Descanso contaminado salvo; falha no chat`, error);
      ui.notifications.warn("A rolagem de Contaminação do descanso foi salva, mas seu anúncio no chat falhou.");
    }
    await announceChange(actor, change);
    return {previousLevel: level, level: nextLevel};
  });
}

function contaminationUpdater(actor) {
  return primaryGM() ?? game.users.find(user => user.active && owns(actor, user));
}

async function sendContaminationCommand(actor, command) {
  const updater = contaminationUpdater(actor);
  assert(updater, "Nenhum proprietário do personagem está conectado.");
  const id = foundry.utils.randomID();
  let timer;
  const response = new Promise((resolve, reject) => {
    pendingCommands.set(id, {updaterId: updater.id, actorUuid: actor.uuid, resolve, reject});
    timer = setTimeout(() => reject(new Error("A atualização de Contaminação ainda não foi confirmada. Confira o nível na ficha antes de tentar novamente.")), 30000);
  });
  try {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({actor}),
      content: "<p>Atualizando Contaminação…</p>",
      whisper: [...new Set([game.user.id, updater.id])],
      flags: {[ID]: {kind: "contamination-command", command: {id, actorUuid: actor.uuid, ...command}}}
    });
    return await response;
  } finally {
    clearTimeout(timer);
    pendingCommands.delete(id);
  }
}

export async function changeContamination(actor, delta) {
  assert(owns(actor), "Você precisa controlar este personagem.");
  assert(Number.isInteger(delta), "Informe um número inteiro de níveis de Contaminação.");
  if (contaminationUpdater(actor)?.id === game.user.id) return applyContaminationChange(actor, delta);
  return sendContaminationCommand(actor, {action: "change", delta});
}

export function contaminationAfterRest(actor, result, config = {}) {
  if ((config.type ?? result.type) !== "long" || !owns(actor) || !contaminationLevel(actor)) return Promise.resolve();
  if (contaminationUpdater(actor)?.id === game.user.id) return applyContaminationRest(actor, result, config);
  return sendContaminationCommand(actor, {action: "rest", restId: restIdentifier(result, config)});
}

export async function ingestContaminationCommand(message) {
  const kind = message.getFlag(ID, "kind");
  if (kind === "contamination-result") {
    const result = message.getFlag(ID, "result");
    const pending = pendingCommands.get(result?.id);
    if (!pending || message.author?.id !== pending.updaterId || result.actorUuid !== pending.actorUuid) return;
    if (result.error) pending.reject(new Error(result.error));
    else pending.resolve(result);
    return;
  }
  if (kind !== "contamination-command") return;
  const command = message.getFlag(ID, "command");
  if (!/^[A-Za-z0-9]{16}$/.test(command?.id ?? "") || typeof command.actorUuid !== "string") return;
  const actor = await fromUuid(command.actorUuid);
  if (!message.author || actor?.documentName !== "Actor" || !owns(actor, message.author)
    || contaminationUpdater(actor)?.id !== game.user.id) return;
  const answered = game.messages.contents.some(reply => reply.getFlag(ID, "kind") === "contamination-result"
    && reply.getFlag(ID, "result")?.id === command.id && reply.author && owns(actor, reply.author));
  if (answered) return;
  let result;
  try {
    if (command.action === "change" && Number.isInteger(command.delta)) {
      result = await applyContaminationChange(actor, command.delta, command.id);
    } else if (command.action === "rest" && typeof command.restId === "string" && command.restId.length <= 200) {
      result = await applyContaminationRest(actor, {}, {type: "long", selosContaminationRestId: command.restId});
    } else if (command.action === "repair") {
      await serialize(() => synchronizeSafely(actor));
      result = {level: contaminationLevel(actor)};
    } else return;
  } catch (error) {
    result = {error: error.message};
  }
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({actor}),
    content: "<p>Contaminação atualizada.</p>",
    whisper: [...new Set([game.user.id, message.author.id])],
    flags: {[ID]: {kind: "contamination-result", result: {id: command.id, actorUuid: actor.uuid,
      previousLevel: result?.previousLevel, level: result?.level ?? contaminationLevel(actor), error: result?.error}}}
  });
}

async function rescanContaminationCommands() {
  for (const message of game.messages.contents) {
    if (message.getFlag(ID, "kind") === "contamination-command") await ingestContaminationCommand(message);
  }
}

export function preventContaminatedRestHealing(actor, result, config = {}) {
  if ((config.type ?? result.type) !== "long" || contaminationLevel(actor) < 3) return;
  const current = actor.system.attributes.hp.value;
  const updates = result.updateData ?? {};
  const planned = updates["system.attributes.hp.value"] ?? updates.system?.attributes?.hp?.value;
  if (!Number.isFinite(planned) || planned <= current) return;
  updates["system.attributes.hp.value"] = current;
  if (updates.system?.attributes?.hp) updates.system.attributes.hp.value = current;
  const restored = Math.max(0, (result.deltas?.hitPoints ?? result.dhp ?? 0) - (planned - current));
  if (result.deltas) result.deltas.hitPoints = restored;
  result.dhp = restored;
}

export function halveContaminatedHitDice(config) {
  const actor = config.subject;
  if (!actor || contaminationLevel(actor) < 2 || !shortRests.has(actor)) return;
  for (const roll of config.rolls ?? []) {
    if (!roll.parts?.length || halvedHitDice.has(roll)) continue;
    roll.parts = [`floor((${roll.parts.join(" + ")}) / 2)`];
    halvedHitDice.add(roll);
  }
}

export function applyContaminationWeakness(rolls, config) {
  const actor = config.subject?.actor ?? config.subject;
  if (!actor?.getFlag || contaminationLevel(actor) < 4) return;
  for (const roll of rolls) {
    let ability = roll.options?.ability;
    if (ability === undefined) ability = roll.data?.roll?.ability;
    if (ability === undefined) ability = config.ability;
    if (ability !== "str" || roll.evaluated || roll._evaluated) continue;
    const modes = roll.constructor.ADV_MODE;
    const advantage = !!roll.options.advantage || roll.options.advantageMode === modes.ADVANTAGE;
    roll.options.advantage = advantage;
    roll.options.disadvantage = true;
    roll.options.advantageMode = advantage ? modes.NORMAL : modes.DISADVANTAGE;
    roll.configureModifiers();
  }
}

function installRestTracking() {
  const ActorClass = CONFIG.Actor.documentClass;
  const prototype = ActorClass.prototype;
  const original = prototype.initiateRest;
  if (typeof original !== "function") return;

  async function trackRest(wrapped, config = {}) {
    const short = config.type === "short";
    if (short) shortRests.set(this, (shortRests.get(this) ?? 0) + 1);
    try {
      return await wrapped({...config, selosContaminationRestId: foundry.utils.randomID()});
    } finally {
      if (short) {
        const remaining = shortRests.get(this) - 1;
        if (remaining) shortRests.set(this, remaining);
        else shortRests.delete(this);
      }
    }
  }

  if (globalThis.libWrapper?.register) {
    libWrapper.register(ID, "CONFIG.Actor.documentClass.prototype.initiateRest", trackRest, "WRAPPER");
  } else {
    prototype.initiateRest = function(config) {
      return trackRest.call(this, original.bind(this), config);
    };
  }
}

function needsSynchronization(actor) {
  const effects = actor.effects?.filter(effect => infectionLevel(effect) !== undefined) ?? [];
  const level = contaminationLevel(actor);
  if (effects.length !== level) return true;
  return effects.some(effect => effect.disabled || effect.isTemporary || effect.transfer
    || effect.changes?.length || effect.statuses?.size
    || !Number.isInteger(infectionLevel(effect)) || infectionLevel(effect) < 1 || infectionLevel(effect) > level
    || effect.name !== `Infecção ${infectionLevel(effect)}`
    || effect.img !== CONTAMINATION_ICON
    || effect.description !== infectionData(infectionLevel(effect), actor).description)
    || new Set(effects.map(infectionLevel)).size !== level;
}

function queueInfectionSynchronization(actor) {
  if (pendingSynchronizations.has(actor)) return;
  pendingSynchronizations.add(actor);
  const synchronization = contaminationUpdater(actor)?.id === game.user.id
    ? serialize(() => synchronizeSafely(actor))
    : sendContaminationCommand(actor, {action: "repair"});
  void synchronization.catch(error => ui.notifications.error(error.message))
    .finally(() => pendingSynchronizations.delete(actor));
}

export function injectContaminationControls(sheet, html) {
  if (game.system.id !== "dnd5e") return;
  const actor = sheet.actor ?? sheet.document;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || actor?.documentName !== "Actor" || !["character", "npc"].includes(actor.type)) return;
  const effects = root.querySelector('.tab[data-tab="effects"]')
    ?? root.querySelector('.effects-element')?.parentElement;
  if (!effects) return;
  root.querySelectorAll(".sd-contamination-controls").forEach(element => element.remove());
  const level = contaminationLevel(actor);
  const controls = document.createElement("div");
  controls.className = "sd-contamination-controls";
  const label = document.createElement("span");
  label.textContent = `Contaminação ${level}/6`;
  label.setAttribute("aria-live", "polite");
  controls.append(label);

  for (const [delta, glyph, title] of [[-1, "−", "Diminuir contaminação"], [1, "+", "Aumentar contaminação"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sd-contamination-step";
    button.textContent = glyph;
    button.title = title;
    button.setAttribute("aria-label", title);
    button.disabled = !owns(actor) || (delta < 0 ? level === 0 : level === 6);
    button.addEventListener("click", async event => {
      event.preventDefault();
      event.stopPropagation();
      controls.querySelectorAll("button").forEach(control => { control.disabled = true; });
      try {
        await changeContamination(actor, delta);
      } catch (error) {
        ui.notifications.error(error.message);
      } finally {
        injectContaminationControls(sheet, root);
      }
    });
    controls.append(button);
  }
  effects.prepend(controls);
  if (owns(actor) && needsSynchronization(actor)) queueInfectionSynchronization(actor);
}

export async function initializeContamination() {
  if (installed) return;
  installed = true;
  installRestTracking();
  for (const actor of game.actors.contents) {
    if (contaminationUpdater(actor)?.id === game.user.id && owns(actor) && needsSynchronization(actor)) {
      await serialize(() => synchronizeSafely(actor));
    }
  }
  await rescanContaminationCommands();
}

export function registerContaminationHooks() {
  Hooks.on("createChatMessage", message => {
    void ingestContaminationCommand(message).catch(error => ui.notifications.error(error.message));
  });
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!["contamination-command", "contamination-result"].includes(message.getFlag(ID, "kind"))) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    if (root) root.hidden = true;
  });
  Hooks.on("userConnected", () => {
    void rescanContaminationCommands().catch(error => ui.notifications.error(error.message));
  });
  Hooks.on("dnd5e.preRollHitDieV2", halveContaminatedHitDice);
  Hooks.on("dnd5e.preRestCompleted", preventContaminatedRestHealing);
  Hooks.on("dnd5e.postD20TestRollConfiguration", applyContaminationWeakness);
  Hooks.on("dnd5e.restCompleted", (actor, result, config) => {
    void contaminationAfterRest(actor, result, config).catch(error => ui.notifications.error(error.message));
  });
  Hooks.on("renderActorSheetV2", injectContaminationControls);
  Hooks.on("renderActorSheet", injectContaminationControls);
  Hooks.on("updateActor", (actor, changes = {}, options, userId) => {
    const changed = Object.hasOwn(changes, `flags.${ID}.contamination`)
      || Object.hasOwn(changes.flags?.[ID] ?? {}, "contamination");
    if (changed && !options?.selosContamination && userId === game.user.id && owns(actor)) {
      queueInfectionSynchronization(actor);
    }
  });
  for (const event of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
    Hooks.on(event, (effect, ...args) => {
      const options = event === "updateActiveEffect" ? args[1] : args[0];
      const userId = event === "updateActiveEffect" ? args[2] : args[1];
      const actor = effect.parent;
      if (options?.selosContamination || userId !== game.user.id || actor?.documentName !== "Actor"
        || infectionLevel(effect) === undefined || !owns(actor)) return;
      queueInfectionSynchronization(actor);
    });
  }
}
