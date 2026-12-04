import { StatusWord } from './StatusWord.tsx';

export default { title: 'Oriel/StatusWord', component: StatusWord, args: { status: 'working' } };

export const Working = {};

export const Waiting = { args: { status: 'blocked' } };

export const Done = { args: { status: 'done' } };

export const Failed = { args: { status: 'failed' } };

export const Stopped = { args: { status: 'stopped' } };
