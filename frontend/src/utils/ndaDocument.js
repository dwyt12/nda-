import { getNdaTemplate } from '../data/ndaTemplates';

const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const formatDate = (value) => {
  if (!value) return 'Not specified';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

export const buildNdaHtml = (nda) => {
  const template = getNdaTemplate(nda.ndaType);
  const documentConfig = template.document;
  const nextSectionNumber = nda.notes ? 8 : 7;

  const obligationItems = documentConfig.obligations
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const exclusionItems = documentConfig.exclusions
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="UTF-8" />
      <title>${escapeHtml(nda.ndaId)}</title>
      <style>
        body {
          font-family: Georgia, 'Times New Roman', serif;
          margin: 52px;
          line-height: 1.72;
          color: #1e293b;
        }
        h1 {
          text-align: center;
          font-size: 24px;
          letter-spacing: 1px;
          margin: 0 0 12px;
          color: #0f172a;
        }
        .subtitle {
          text-align: center;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 1.6px;
          color: #475569;
          margin-bottom: 28px;
        }
        .meta {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 24px;
          font-size: 12px;
          color: #475569;
        }
        .party-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
          margin-bottom: 26px;
        }
        .party-box {
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 14px 16px;
          background: #f8fafc;
        }
        .party-label {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #475569;
          margin-bottom: 8px;
        }
        .section-title {
          margin-top: 22px;
          margin-bottom: 10px;
          padding-bottom: 6px;
          border-bottom: 1px solid #cbd5e1;
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 0.8px;
          color: #0f172a;
        }
        p {
          margin: 0 0 10px;
          text-align: justify;
        }
        ul {
          margin: 0 0 12px 20px;
          padding: 0;
        }
        li {
          margin-bottom: 6px;
        }
        .note-box {
          border-left: 4px solid ${escapeHtml(template.colors.accent)};
          background: #f8fafc;
          padding: 12px 14px;
          border-radius: 8px;
        }
        .signatures {
          display: flex;
          justify-content: space-between;
          gap: 28px;
          margin-top: 56px;
        }
        .signature-box {
          width: 48%;
        }
        .signature-line {
          border-top: 1px solid #0f172a;
          margin-top: 42px;
          padding-top: 8px;
          font-size: 12px;
        }
        .footer {
          margin-top: 40px;
          font-size: 10px;
          text-align: center;
          color: #64748b;
        }
      </style>
    </head>
    <body>
      <div class="meta">
        <span>Document ID: ${escapeHtml(nda.ndaId)}</span>
        <span>Type: ${escapeHtml(nda.ndaType || template.label)}</span>
        <span>Status: ${escapeHtml((nda.status || 'pending').toUpperCase())}</span>
      </div>

      <h1>${escapeHtml(documentConfig.agreementTitle)}</h1>
      <div class="subtitle">${escapeHtml(template.category)}</div>

      <div class="party-grid">
        <div class="party-box">
          <div class="party-label">Disclosing Party</div>
          <strong>${escapeHtml(nda.companyName || 'TechGuard Solutions Inc.')}</strong><br />
          ${escapeHtml(nda.disclosingAddress || '123 Business Ave, Wilmington, DE 19801')}
        </div>
        <div class="party-box">
          <div class="party-label">Receiving Party</div>
          <strong>${escapeHtml(nda.signerName || nda.signerEmail)}</strong><br />
          ${escapeHtml(nda.signerEmail)}<br />
          ${escapeHtml(nda.receivingAddress || 'Address to be provided')}
        </div>
        <div class="party-box">
          <div class="party-label">Counterparty / Partner</div>
          <strong>${escapeHtml(nda.partnerName)}</strong><br />
          ${escapeHtml(nda.partnerEmail)}
        </div>
      </div>

      <div class="section-title">1. Purpose</div>
      <p>${escapeHtml(documentConfig.purpose)}</p>

      <div class="section-title">2. Definition of Confidential Information</div>
      <p>${escapeHtml(documentConfig.definition)}</p>

      <div class="section-title">3. Obligations of the Receiving Party</div>
      <ul>${obligationItems}</ul>

      <div class="section-title">4. Exclusions</div>
      <p>Confidential Information does not include the following categories of information:</p>
      <ul>${exclusionItems}</ul>

      <div class="section-title">5. ${escapeHtml(documentConfig.specialClauseTitle)}</div>
      <p>${escapeHtml(documentConfig.specialClauseBody)}</p>

      <div class="section-title">6. Term</div>
      <p>${escapeHtml(documentConfig.term)}</p>
      <p>This Agreement is effective as of ${escapeHtml(formatDate(nda.generatedDate))} and expires on ${escapeHtml(formatDate(nda.expirationDate))} unless earlier terminated in writing by the parties.</p>

      <div class="section-title">7. Governing Law and Remedies</div>
      <p>${escapeHtml(documentConfig.governingLaw)}</p>

      ${
        nda.notes
          ? `<div class="section-title">8. Additional Notes</div><div class="note-box">${escapeHtml(nda.notes)}</div>`
          : ''
      }

      <div class="section-title">${nextSectionNumber}. Signatures</div>
      <div class="signatures">
        <div class="signature-box">
          <div><strong>For the Company</strong></div>
          <div class="signature-line">
            Authorized Signature<br /><br />
            Printed Name<br /><br />
            Date: ${escapeHtml(formatDate(new Date().toISOString()))}
          </div>
        </div>
        <div class="signature-box">
          <div><strong>For the Receiving Party</strong></div>
          <div class="signature-line">
            ${escapeHtml(nda.signerName || nda.signerEmail)}<br /><br />
            Signature<br /><br />
            Date: ${
              nda.status === 'signed' && nda.signedAt
                ? escapeHtml(formatDate(nda.signedAt))
                : '____________________'
            }
          </div>
        </div>
      </div>

      <div class="footer">
        ${escapeHtml(nda.ndaId)} | Generated by NDA Management System | Confidential document workflow
      </div>
    </body>
  </html>`;
};

export const openNdaPrintPreview = (nda) => {
  const html = buildNdaHtml(nda);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');

  if (!win) {
    alert('Please allow popups for localhost to view or print the NDA.');
    return;
  }

  setTimeout(() => {
    win.print();
  }, 800);
};
