import './helpers/env';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleanDiagrams, diagramsSchema } from '../src/services/diagram.service';
import type { RepoFile } from '../src/types/repo.types';

const files = [{ path: 'src/models/User.ts' }, { path: 'src/services/auth.ts' }] as RepoFile[];

const raw = diagramsSchema.parse({
  useCase: {
    systemName: 'Shop',
    actors: [{ id: 'User', name: 'Customer' }, { id: 'user', name: 'Duplicate' }],
    useCases: [{ id: 'login', name: 'Log in' }, { id: 'buy', name: 'Buy' }],
    links: [{ actor: 'user', useCase: 'login' }, { actor: 'ghost', useCase: 'login' }, { actor: 'user', useCase: 'login' }],
    relations: [{ from: 'buy', to: 'login', type: 'include' }, { from: 'buy', to: 'buy', type: 'extend' }],
  },
  classDiagram: {
    classes: [
      { name: 'User', stereotype: 'Model', path: 'src/models/User.ts', attributes: ['+email: string'], methods: ['+login()'] },
      { name: 'Fake Class<T>', stereotype: 'service', path: 'src/invented.ts', attributes: [], methods: [] },
    ],
    relations: [{ from: 'User', to: 'FakeClassT', type: 'weird', label: '' }, { from: 'User', to: 'Ghost', type: 'association', label: '' }],
  },
  activity: {
    title: 'Checkout',
    steps: [{ id: 'a', type: 'action', label: 'Open cart' }, { id: 'e', type: 'end', label: 'Done' }],
    transitions: [{ from: 'a', to: 'e', label: '' }, { from: 'a', to: 'nowhere', label: '' }],
  },
  sequence: {
    title: 'Login',
    participants: [{ id: 'u', name: 'User', kind: 'actor' }, { id: 'api', name: 'API', kind: 'banana' }],
    messages: [{ from: 'u', to: 'api', text: 'POST /login', kind: 'call' }, { from: 'api', to: 'zz', text: 'x', kind: 'call' }],
  },
});

const d = cleanDiagrams(raw, files);

describe('UML diagram cleanup (AI output is never trusted)', () => {
  it('removes duplicate actors and broken links', () => {
    assert.equal(d.useCase.actors.length, 1);
    assert.equal(d.useCase.links.length, 1);
    assert.equal(d.useCase.relations.length, 1);
  });

  it('keeps real file paths and drops invented ones', () => {
    assert.equal(d.classDiagram.classes[0].path, 'src/models/User.ts');
    assert.equal(d.classDiagram.classes[1].path, null);
    assert.equal(d.classDiagram.classes[1].name, 'FakeClassT');
  });

  it('turns unknown relation types into association and drops ghosts', () => {
    assert.deepEqual(d.classDiagram.relations.map((r) => r.type), ['association']);
  });

  it('adds a start step and removes broken transitions', () => {
    assert.equal(d.activity.steps[0].type, 'start');
    assert.equal(d.activity.transitions.length, 1);
  });

  it('fixes unknown participant kinds and broken messages', () => {
    assert.equal(d.sequence.participants[1].kind, 'participant');
    assert.equal(d.sequence.messages.length, 1);
  });
});
