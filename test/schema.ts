import { readFileSync } from 'node:fs';
import { Ajv2020 } from 'ajv/dist/2020.js';

const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../schema/v1/${name}`, import.meta.url), 'utf8')) as object;

const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
ajv.addSchema(read('view-model.schema.json'));
ajv.addSchema(read('recording.schema.json'));

export const validRecording = ajv.getSchema('https://oriel.kurvball.ca/schema/v1/recording.schema.json')!;
export const validModel = ajv.getSchema('https://oriel.kurvball.ca/schema/v1/view-model.schema.json')!;
const actaRecord = JSON.parse(
  readFileSync(
    new URL('../node_modules/@kurvball/acta/schema/v1/record.schema.json', import.meta.url),
    'utf8',
  ),
) as object;
ajv.addSchema(actaRecord);

export const validActaRecord = ajv.getSchema('https://acta.kurvball.ca/schema/v1/record.schema.json')!;
export const errorsOf = (check: { errors?: unknown }) => JSON.stringify(check.errors, null, 2);
