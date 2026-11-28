import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSummaryPdfFilename,
  createSummaryPdfDocument,
  normalizePdfText,
} from './summaryPdf';
import type { NoteSummary } from '../types/study';

test('buildSummaryPdfFilename produces clean lowercase pdf filenames', () => {
  assert.equal(
    buildSummaryPdfFilename('BIO 101: Cellular Respiration & ATP'),
    'bio-101-cellular-respiration-atp-summary.pdf'
  );
  assert.equal(buildSummaryPdfFilename('   '), 'studyflow-summary.pdf');
});

test('normalizePdfText converts typographic symbols to ASCII equivalents for Helvetica', () => {
  assert.equal(
    normalizePdfText('Glucose → Pyruvate — yields ≥ 2 ATP'),
    'Glucose -> Pyruvate - yields >= 2 ATP'
  );
});

test('createSummaryPdfDocument generates a valid PDF byte buffer with summary content', () => {
  const sampleSummary: NoteSummary = {
    title: 'Cellular Respiration Overview',
    overview: 'Cells oxidize glucose to produce ATP through glycolysis, the Krebs cycle, and oxidative phosphorylation.',
    keyTakeaways: [
      'Glycolysis yields 2 net ATP in the cytosol.',
      'Oxygen serves as the final electron acceptor at Complex IV.',
    ],
    concepts: [
      {
        term: 'Glycolysis',
        definition: 'Breakdown of 6-carbon glucose into two 3-carbon pyruvate molecules.',
        importance: 'Provides initial ATP anaerobically.',
      },
      {
        term: 'Chemiosmosis',
        definition: 'ATP synthesis driven by H+ ion flow through ATP synthase.',
        importance: 'Produces the majority of cellular ATP.',
      },
    ],
  };

  const doc = createSummaryPdfDocument(sampleSummary);
  const output = doc.output('arraybuffer');
  assert.ok(output.byteLength > 500, 'Generated PDF should be non-empty');
  const header = new TextDecoder().decode(new Uint8Array(output.slice(0, 5)));
  assert.equal(header, '%PDF-');
});
