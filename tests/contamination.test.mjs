import test from "node:test";
import assert from "node:assert/strict";
import {ID} from "../selos-de-drakkenheim/scripts/core.mjs";
import * as contamination from "../selos-de-drakkenheim/scripts/contamination.mjs";

class Collection extends Map {
  filter(callback) { return [...this.values()].filter(callback); }
  find(callback) { return [...this.values()].find(callback); }
  get contents() { return [...this.values()]; }
}

let actor, dice, messages, warnings, effectId, databaseOperations;
const hooks = new Map();

function configureDatabaseOperation(parent, documentName, operation) {
  // Foundry V14 mutates these options and retains parentUuid after building its socket request.
  operation.parent = documentName === "Actor" ? parent.parent : parent;
  if (!operation.parent && operation.parentUuid === parent.uuid) operation.parent = parent;
  if (documentName === "Actor" && operation.parent?.documentName === "Actor") {
    throw new Error("Actor is not a valid embedded Document within the Actor Document");
  }
  operation.documentName = documentName;
  if (operation.parent) {
    operation.parentUuid = operation.parent.uuid;
    delete operation.parent;
  }
  databaseOperations.push(operation);
}

class ActorFixture {
  constructor() {
    this.uuid = "Actor.hero";
    this.documentName = "Actor";
    this.name = "Mirela";
    this.type = "character";
    this.flags = {[ID]: {}};
    this.effects = new Collection();
    this.items = new Collection([["sword", {id: "sword", name: "Espada", system: {quantity: 1}}]]);
    this.system = {attributes: {hp: {value: 4, max: 20, effectiveMax: 20}}};
  }
  getFlag(scope, key) { return structuredClone(this.flags[scope]?.[key]); }
  testUserPermission(user) { return user.id === "owner" || user.isGM; }
  async update(changes, operation = {}) {
    if (this.failUpdate) throw new Error("Gravação indisponível");
    configureDatabaseOperation(this, "Actor", operation);
    for (const [key, value] of Object.entries(changes)) {
      const path = key.split(".");
      let target = this;
      for (const part of path.slice(0, -1)) target = target[part] ??= {};
      target[path.at(-1)] = structuredClone(value);
    }
  }
  async createEmbeddedDocuments(type, sources, operation = {}) {
    assert.equal(type, "ActiveEffect");
    if (this.failEffects) { this.failEffects = false; throw new Error("Efeitos indisponíveis"); }
    configureDatabaseOperation(this, type, operation);
    return sources.map(source => {
      const effect = {
        ...structuredClone(source), id: `effect-${++effectId}`, parent: this,
        getFlag(scope, key) { return this.flags?.[scope]?.[key]; }
      };
      this.effects.set(effect.id, effect);
      return effect;
    });
  }
  async updateEmbeddedDocuments(type, updates, operation = {}) {
    assert.equal(type, "ActiveEffect");
    configureDatabaseOperation(this, type, operation);
    for (const update of updates) Object.assign(this.effects.get(update._id), structuredClone(update));
  }
  async deleteEmbeddedDocuments(type, ids, operation = {}) {
    assert.equal(type, "ActiveEffect");
    configureDatabaseOperation(this, type, operation);
    for (const id of ids) this.effects.delete(id);
  }
  async initiateRest(config) { return this.restAction?.(config); }
}

class RollFixture {
  constructor(formula) { this.formula = formula; }
  async evaluate() {
    assert.ok(dice.length, `Rolagem inesperada de ${this.formula}`);
    this.total = dice.shift();
    return this;
  }
  async toMessage(data, options) {
    assert.equal(options.rollMode, "publicroll");
    return ChatMessage.create({...data, rolls: [this]});
  }
}

class D20Fixture {
  static ADV_MODE = {NORMAL: 0, ADVANTAGE: 1, DISADVANTAGE: -1};
  constructor(ability, options = {}) {
    this.options = {ability, advantageMode: 0, ...options};
    this.configured = 0;
  }
  configureModifiers() { this.configured++; }
}

function reset(level = 0) {
  actor = new ActorFixture();
  actor.flags[ID].contamination = level;
  dice = [];
  messages = [];
  warnings = [];
  effectId = 0;
  databaseOperations = [];
  const user = {id: "owner", active: true, isGM: false};
  globalThis.game = {user, system: {id: "dnd5e"}, users: new Collection([[user.id, user]]), actors: new Collection(), messages: new Collection()};
  globalThis.CONFIG = {Actor: {documentClass: ActorFixture}};
  globalThis.Roll = RollFixture;
  globalThis.foundry = {utils: {randomID: () => String(++effectId).padStart(16, "A")}};
  globalThis.ChatMessage = {
    getSpeaker: ({actor}) => ({actor: actor.uuid}),
    async create(data) {
      const message = {...data, id: foundry.utils.randomID(), author: game.user,
        getFlag(scope, key) { return this.flags?.[scope]?.[key]; }};
      messages.push(message);
      game.messages.set(message.id, message);
      return message;
    }
  };
  globalThis.fromUuid = async uuid => uuid === actor.uuid ? actor : null;
  globalThis.ui = {notifications: {warn: message => warnings.push(message), error: message => warnings.push(message)}};
  globalThis.Hooks = {on(name, callback) { hooks.set(name, callback); }};
}

reset();
await contamination.initializeContamination();
contamination.registerContaminationHooks();

test("contaminação existente ausente ou inválida tem limites de zero a seis", () => {
  reset();
  for (const [value, expected] of [[undefined, 0], [null, 0], ["3", 3], [-1, 0], [9, 6], [2.9, 2], ["invalid", 0]]) {
    actor.flags[ID].contamination = value;
    assert.equal(contamination.contaminationLevel(actor), expected);
  }
});

test("ganhar níveis cria um efeito passivo por nível e um teste de mutação para cada ganho", async () => {
  reset(); dice.push(6, 2, 3);
  await contamination.changeContamination(actor, 3);
  assert.equal(contamination.contaminationLevel(actor), 3);
  assert.deepEqual(actor.effects.contents.map(effect => effect.name), ["Infecção 1", "Infecção 2", "Infecção 3"]);
  for (const effect of actor.effects.values()) {
    assert.equal(effect.img, contamination.CONTAMINATION_ICON);
    assert.equal(effect.disabled, false);
    assert.equal(effect.transfer, false);
    assert.deepEqual(effect.duration, {});
    assert.deepEqual(effect.statuses, []);
  }
  assert.equal(messages.filter(message => message.flags[ID].kind === "contamination-mutation").length, 3);
  assert.match(messages[0].flavor, /Nenhuma mutação/);
  assert.match(messages[1].flavor, /Adquire uma mutação/);
  assert.match(messages[2].flavor, /Adquire uma mutação/);
});

test("diminuir remove somente infecções acima do nível atual e preserva inventário e outros efeitos", async () => {
  reset(5);
  await contamination.synchronizeInfections(actor);
  const foreign = {id: "foreign", name: "Infecção 6", getFlag() { return undefined; }};
  actor.effects.set(foreign.id, foreign);
  const inventory = structuredClone(actor.items.contents);
  await contamination.changeContamination(actor, -3);
  assert.deepEqual(actor.effects.contents.map(effect => effect.name), ["Infecção 1", "Infecção 2", "Infecção 6"]);
  assert.deepEqual(actor.items.contents, inventory);
  await contamination.changeContamination(actor, -10);
  assert.deepEqual(actor.effects.contents, [foreign]);
  assert.equal(dice.length, 0);
});

test("nível seis publica transformação e não cria infecção sete ou rolagens extras", async () => {
  reset(5); dice.push(6);
  await contamination.changeContamination(actor, 1);
  assert.equal(actor.effects.size, 6);
  assert.match(messages[0].flavor, /Adquire uma mutação/);
  assert.equal(messages[1].flags[ID].kind, "contamination-transformation");
  await contamination.changeContamination(actor, 1);
  assert.equal(messages.length, 2);
});

test("alterações rápidas são serializadas e não duplicam os efeitos", async () => {
  reset(); dice.push(6, 6, 6);
  await Promise.all([contamination.changeContamination(actor, 1), contamination.changeContamination(actor, 1), contamination.changeContamination(actor, 1)]);
  assert.equal(contamination.contaminationLevel(actor), 3);
  assert.equal(actor.effects.size, 3);
});

test("subir e descer após a primeira Infecção usa opções independentes para personagem e efeitos", async () => {
  reset(); dice.push(...Array(9).fill(6));
  const inventory = structuredClone(actor.items.contents);
  for (const [delta, expected] of [[1, 1], [1, 2], [-1, 1], [1, 2], [-2, 0], [6, 6], [-6, 0]]) {
    await contamination.changeContamination(actor, delta);
    assert.equal(contamination.contaminationLevel(actor), expected);
    assert.equal(actor.effects.size, expected);
  }
  assert.equal(new Set(databaseOperations).size, databaseOperations.length);
  assert.deepEqual(actor.items.contents, inventory);
});

test("permissões e deltas inválidos impedem alterações", async () => {
  reset(); game.user = {id: "stranger", isGM: false};
  await assert.rejects(contamination.changeContamination(actor, 1), /controlar/);
  game.user.id = "owner";
  for (const delta of [1.5, NaN, "1"]) await assert.rejects(contamination.changeContamination(actor, delta), /inteiro/);
  assert.equal(actor.effects.size, 0);
});

test("reconciliação restaura sintomas desativados, ausentes ou duplicados sem novas mutações", async () => {
  reset(4); await contamination.synchronizeInfections(actor);
  const effect = actor.effects.contents[1]; effect.disabled = true;
  const deleted = actor.effects.contents[2]; actor.effects.delete(deleted.id);
  actor.effects.set("duplicate", {...effect, id: "duplicate"});
  await contamination.synchronizeInfections(actor);
  assert.equal(actor.effects.size, 4);
  assert.ok(actor.effects.contents.every(effect => !effect.disabled));
  assert.equal(new Set(actor.effects.contents.map(effect => effect.name)).size, 4);
  assert.deepEqual(messages, []);
});

test("falha ao gravar nível não anuncia nem aplica efeitos", async () => {
  reset(); dice.push(2); actor.failUpdate = true;
  await assert.rejects(contamination.changeContamination(actor, 1), /Gravação/);
  assert.equal(contamination.contaminationLevel(actor), 0);
  assert.equal(actor.effects.size, 0);
  assert.deepEqual(messages, []);
});

test("efeitos interrompidos podem ser reparados com o nível salvo sem novo sorteio", async t => {
  reset(); dice.push(6); actor.failEffects = true; t.mock.method(console, "error", () => {});
  await contamination.changeContamination(actor, 1);
  assert.equal(contamination.contaminationLevel(actor), 1);
  assert.equal(warnings.length, 1);
  await contamination.synchronizeInfections(actor);
  assert.equal(actor.effects.size, 1);
  assert.equal(messages.length, 1);
});

test("descanso longo com um natural ganha nível e testa mutação uma única vez", async () => {
  reset(2); dice.push(1, 3);
  const result = {type: "long", message: {uuid: "ChatMessage.rest"}};
  await contamination.contaminationAfterRest(actor, result);
  assert.equal(contamination.contaminationLevel(actor), 3);
  assert.equal(messages[0].rolls[0].formula, "1d20");
  assert.equal(messages[1].rolls[0].formula, "1d6");
  assert.match(messages[1].flavor, /Adquire uma mutação/);
  await contamination.contaminationAfterRest(actor, result);
  assert.equal(messages.length, 2);
});

test("descanso sem mensagem usa identificador do fluxo e não duplica o d20", async () => {
  reset(1); dice.push(20);
  const config = {type: "long", selosContaminationRestId: "rest-without-chat"};
  await contamination.contaminationAfterRest(actor, {}, config);
  await contamination.contaminationAfterRest(actor, {}, config);
  assert.equal(messages.length, 1);
  assert.equal(contamination.contaminationLevel(actor), 1);
});

test("personagem limpo e descanso curto não rolam progressão", async () => {
  reset(); await contamination.contaminationAfterRest(actor, {type: "long"});
  actor.flags[ID].contamination = 4;
  await contamination.contaminationAfterRest(actor, {type: "short"});
  assert.deepEqual(messages, []);
});

test("nível três bloqueia apenas recuperação de PV do descanso longo, mantendo recursos e Dados de Vida", () => {
  reset(3);
  const result = {type: "long", updateData: {"system.attributes.hp.value": 20, "system.spells.spell1.value": 4, "system.attributes.hp.temp": 0}, updateItems: [{_id: "class", "system.hd.spent": 0}], dhp: 16, deltas: {hitPoints: 16, hitDice: 2}};
  contamination.preventContaminatedRestHealing(actor, result);
  assert.equal(result.updateData["system.attributes.hp.value"], 4);
  assert.equal(result.dhp, 0);
  assert.equal(result.deltas.hitPoints, 0);
  assert.equal(result.deltas.hitDice, 2);
  assert.equal(result.updateData["system.spells.spell1.value"], 4);
  assert.equal(result.updateItems[0]["system.hd.spent"], 0);
});

test("recuperação de PV aninhada também é bloqueada, sem afetar nível dois ou descanso curto", () => {
  reset(4);
  const result = {type: "long", updateData: {system: {attributes: {hp: {value: 20}}}}, deltas: {hitPoints: 16}};
  contamination.preventContaminatedRestHealing(actor, result);
  assert.equal(result.updateData.system.attributes.hp.value, 4);
  actor.flags[ID].contamination = 2;
  const unaffected = {type: "long", updateData: {"system.attributes.hp.value": 20}};
  contamination.preventContaminatedRestHealing(actor, unaffected);
  assert.equal(unaffected.updateData["system.attributes.hp.value"], 20);
  actor.flags[ID].contamination = 4; unaffected.type = "short";
  contamination.preventContaminatedRestHealing(actor, unaffected);
  assert.equal(unaffected.updateData["system.attributes.hp.value"], 20);
});

test("cura de Dados de Vida é reduzida antes do limite de PV e somente durante descanso curto", async () => {
  reset(2);
  const formula = "max(0, 1d8 + @abilities.con.mod)";
  const outside = {subject: actor, rolls: [{parts: [formula]}]};
  contamination.halveContaminatedHitDice(outside);
  assert.deepEqual(outside.rolls[0].parts, [formula]);
  actor.restAction = async () => {
    const config = {subject: actor, rolls: [{parts: [formula]}]};
    contamination.halveContaminatedHitDice(config);
    contamination.halveContaminatedHitDice(config);
    const expression = config.rolls[0].parts[0].replace("1d8", "6").replace("@abilities.con.mod", "2");
    const healing = Function("floor", "max", `return ${expression}`)(Math.floor, Math.max);
    assert.equal(healing, 4);
    assert.equal(Math.min(20 - 19, healing), 1);
  };
  await actor.initiateRest({type: "short"});
  contamination.halveContaminatedHitDice(outside);
  assert.deepEqual(outside.rolls[0].parts, [formula]);
});

test("cancelar descanso ou lançar erro limpa o contexto de Dados de Vida", async () => {
  reset(2); actor.restAction = async () => { throw new Error("Cancelado"); };
  await assert.rejects(actor.initiateRest({type: "short"}), /Cancelado/);
  const config = {subject: actor, rolls: [{parts: ["1d8"]}]};
  contamination.halveContaminatedHitDice(config);
  assert.equal(config.rolls[0].parts[0], "1d8");
});

test("Enfraquecido afeta ataques de Força e aplica cancelamento normal com vantagem", () => {
  reset(4);
  const roll = new D20Fixture("str");
  contamination.applyContaminationWeakness([roll], {subject: {actor}});
  assert.equal(roll.options.advantageMode, -1);
  const advantage = new D20Fixture("str", {advantageMode: 1});
  contamination.applyContaminationWeakness([advantage], {subject: actor});
  contamination.applyContaminationWeakness([advantage], {subject: actor});
  assert.equal(advantage.options.advantageMode, 0);
});

test("Enfraquecido usa o atributo final da perícia e termina ao reduzir para nível três", () => {
  reset(5);
  const strength = new D20Fixture(undefined); strength.data = {roll: {ability: "str"}};
  const dexterity = new D20Fixture("dex");
  const noAbility = new D20Fixture(null);
  contamination.applyContaminationWeakness([strength, dexterity, noAbility], {subject: actor, ability: "str"});
  assert.equal(strength.options.advantageMode, -1);
  assert.equal(dexterity.configured, 0);
  assert.equal(noAbility.configured, 0);
  actor.flags[ID].contamination = 3;
  const unaffected = new D20Fixture("str");
  contamination.applyContaminationWeakness([unaffected], {subject: actor});
  assert.equal(unaffected.configured, 0);
});

test("Perturbado permanece descritivo sem criar condições automáticas adicionais", async () => {
  reset(5); await contamination.synchronizeInfections(actor);
  const fifth = actor.effects.contents.find(effect => effect.name === "Infecção 5");
  assert.match(fifth.description, /manualmente/);
  assert.deepEqual(fifth.changes, []);
  assert.deepEqual(fifth.statuses, []);
  assert.equal(actor.effects.size, 5);
});

test("nomes de personagem são escapados nos avisos de mutação e transformação", async () => {
  reset(5); actor.name = '<img src=x onerror="bad()">'; dice.push(1);
  await contamination.changeContamination(actor, 1);
  for (const message of messages) {
    const html = message.flavor ?? message.content;
    assert.ok(!html.includes("<img"));
    assert.ok(html.includes("&lt;img"));
  }
});

function commandMessage(id, delta, author) {
  return {author, getFlag(scope, key) {
    if (key === "kind") return "contamination-command";
    if (key === "command") return {id, actorUuid: actor.uuid, action: "change", delta};
  }};
}

test("comandos simultâneos de proprietários diferentes são serializados pelo mestre", async () => {
  reset(); dice.push(6, 6);
  const owner = game.user;
  const gm = {id: "gm", active: true, isGM: true};
  game.users.set(gm.id, gm); game.users.activeGM = gm; game.user = gm;
  const first = commandMessage("AAAAAAAAAAAAAAA1", 1, owner);
  const second = commandMessage("AAAAAAAAAAAAAAA2", 1, gm);
  await Promise.all([contamination.ingestContaminationCommand(first), contamination.ingestContaminationCommand(second)]);
  assert.equal(contamination.contaminationLevel(actor), 2);
  assert.equal(actor.effects.size, 2);
  assert.equal(messages.filter(message => message.getFlag(ID, "kind") === "contamination-mutation").length, 2);
  await contamination.ingestContaminationCommand(first);
  assert.equal(contamination.contaminationLevel(actor), 2);
  assert.equal(messages.filter(message => message.getFlag(ID, "kind") === "contamination-mutation").length, 2);
});

test("identidade forjada não permite alterar a Contaminação de outro personagem", async () => {
  reset(); const gm = {id: "gm", active: true, isGM: true};
  game.users.set(gm.id, gm); game.users.activeGM = gm; game.user = gm;
  await contamination.ingestContaminationCommand(commandMessage("AAAAAAAAAAAAAAA1", 1, {id: "stranger"}));
  await contamination.ingestContaminationCommand(commandMessage("AAAAAAAAAAAAAAA2", 1, undefined));
  assert.equal(contamination.contaminationLevel(actor), 0);
  assert.deepEqual(messages, []);
});

test("botão do jogador recebe confirmação do mestre sem aprovação manual", async () => {
  reset(); dice.push(6);
  const owner = game.user;
  const gm = {id: "gm", active: true, isGM: true};
  game.users.set(gm.id, gm); game.users.activeGM = gm;
  const create = ChatMessage.create;
  ChatMessage.create = async data => {
    const message = await create(data);
    const kind = message.getFlag(ID, "kind");
    if (kind === "contamination-command") {
      game.user = gm;
      await contamination.ingestContaminationCommand(message);
      game.user = owner;
    } else if (kind === "contamination-result") await contamination.ingestContaminationCommand(message);
    return message;
  };
  const result = await contamination.changeContamination(actor, 1);
  assert.equal(result.level, 1);
  assert.equal(actor.effects.size, 1);
});

test("um proprietário conectado processa alterações quando não há mestre conectado", async () => {
  reset(); dice.push(6);
  const first = game.user;
  const second = {id: "second-owner", active: true, isGM: false};
  game.users.set(second.id, second);
  actor.testUserPermission = user => [first.id, second.id].includes(user.id);
  game.user = second;
  const create = ChatMessage.create;
  ChatMessage.create = async data => {
    const message = await create(data);
    if (message.getFlag(ID, "kind") === "contamination-command") {
      game.user = first;
      await contamination.ingestContaminationCommand(message);
      game.user = second;
    } else if (message.getFlag(ID, "kind") === "contamination-result") {
      await contamination.ingestContaminationCommand(message);
    }
    return message;
  };
  assert.equal((await contamination.changeContamination(actor, 1)).level, 1);
  assert.equal(actor.effects.size, 1);
});

test("hook de edição manual restaura Infecção desativada sem sortear novamente", async () => {
  reset(4); await contamination.synchronizeInfections(actor);
  const effect = actor.effects.contents[3]; effect.disabled = true;
  hooks.get("updateActiveEffect")(effect, {disabled: true}, {}, game.user.id);
  const {serialize} = await import("../selos-de-drakkenheim/scripts/service.mjs");
  await serialize(() => {});
  assert.equal(effect.disabled, false);
  assert.equal(messages.length, 0);
});

test("rastreamento de descanso usa libWrapper quando disponível e limpa cancelamentos", async () => {
  reset(2);
  const original = ActorFixture.prototype.initiateRest;
  let registered = false;
  globalThis.libWrapper = {register(moduleId, target, wrapper, type) {
    assert.equal(moduleId, ID);
    assert.equal(target, "CONFIG.Actor.documentClass.prototype.initiateRest");
    assert.equal(type, "WRAPPER");
    registered = true;
    ActorFixture.prototype.initiateRest = function(config) {
      return wrapper.call(this, original.bind(this), config);
    };
  }};
  try {
    const withWrapper = await import("../selos-de-drakkenheim/scripts/contamination.mjs?lib-wrapper-test");
    await withWrapper.initializeContamination();
    assert.equal(registered, true);
    actor.restAction = async () => {
      const config = {subject: actor, rolls: [{parts: ["1d8"]}]};
      withWrapper.halveContaminatedHitDice(config);
      assert.equal(config.rolls[0].parts[0], "floor((1d8) / 2)");
      throw new Error("Cancelado");
    };
    await assert.rejects(actor.initiateRest({type: "short"}), /Cancelado/);
    const outside = {subject: actor, rolls: [{parts: ["1d8"]}]};
    withWrapper.halveContaminatedHitDice(outside);
    assert.equal(outside.rolls[0].parts[0], "1d8");
  } finally {
    delete globalThis.libWrapper;
    ActorFixture.prototype.initiateRest = original;
  }
});
