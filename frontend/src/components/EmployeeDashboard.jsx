import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, orderBy } from 'firebase/firestore';

export const EmployeeDashboard = ({ user }) => {
  const [ndas, setNdas] = useState([]);
  const [showNewNdaForm, setShowNewNdaForm] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [disclosingAddress, setDisclosingAddress] = useState('');
  const [receivingAddress, setReceivingAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCompliance, setShowCompliance] = useState(false);

  useEffect(() => {
    fetchMyNDAs();
  }, []);

  const fetchMyNDAs = async () => {
    try {
      const q = query(
        collection(db, 'ndas'),
        where('signerEmail', '==', user.email),
        orderBy('generatedDate', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const ndaList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNdas(ndaList);
    } catch (error) {
      console.error("Error fetching NDAs:", error);
    }
  };

  const generateNDA = async () => {
    if (!partnerName || !partnerEmail) {
      alert("Please fill in both partner name and email");
      return;
    }

    setLoading(true);
    
    try {
      const ndaId = `NDA-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      const expirationDate = new Date();
      expirationDate.setFullYear(expirationDate.getFullYear() + 1);
      
      const ndaData = {
        ndaId: ndaId,
        signerName: user.displayName || user.email,
        signerEmail: user.email,
        partnerName: partnerName,
        partnerEmail: partnerEmail,
        companyName: "TechGuard Solutions Inc.",
        disclosingAddress: disclosingAddress || "123 Business Ave, Wilmington, DE 19801",
        receivingAddress: receivingAddress || "[To be provided]",
        generatedDate: new Date().toISOString(),
        expirationDate: expirationDate.toISOString(),
        status: 'pending',
      };
      
      await addDoc(collection(db, 'ndas'), ndaData);
      
      setPartnerName('');
      setPartnerEmail('');
      setDisclosingAddress('');
      setReceivingAddress('');
      setShowNewNdaForm(false);
      await fetchMyNDAs();
      
      alert(`✅ NDA ${ndaId} generated successfully!`);
    } catch (error) {
      console.error("Error generating NDA:", error);
      alert("Error generating NDA: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const signNDA = async (ndaId) => {
    try {
      await updateDoc(doc(db, 'ndas', ndaId), {
        status: 'signed',
        signedAt: new Date().toISOString(),
      });
      await fetchMyNDAs();
      alert('✅ NDA signed successfully!');
    } catch (error) {
      console.error("Error signing NDA:", error);
      alert("Error signing NDA: " + error.message);
    }
  };

  const downloadPDF = (nda) => {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Non-Disclosure Agreement - ${nda.ndaId}</title>
        <meta charset="UTF-8">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Times New Roman', Arial, sans-serif; margin: 50px; line-height: 1.6; color: #1f2937; background: white; }
          .container { max-width: 800px; margin: 0 auto; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 20px; }
          h1 { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
          .nda-id { text-align: right; font-size: 11px; color: #666; margin-bottom: 20px; }
          .section { margin-bottom: 20px; }
          .section-title { font-weight: bold; font-size: 14px; margin-bottom: 10px; margin-top: 15px; }
          .section-content { margin-left: 20px; font-size: 13px; }
          .party-info { margin: 15px 0; padding: 10px; border: 1px solid #ddd; background: #f9fafb; }
          .signature-line { margin-top: 40px; display: flex; justify-content: space-between; }
          .signature-box { width: 45%; }
          .signature { border-top: 1px solid #000; margin-top: 30px; padding-top: 8px; font-size: 12px; }
          .footer { margin-top: 60px; text-align: center; font-size: 9px; color: #666; border-top: 1px solid #ddd; padding-top: 20px; }
          ul { margin-left: 30px; margin-top: 5px; }
          li { margin: 5px 0; }
          @media print { body { margin: 0; padding: 20px; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="nda-id">Document ID: ${nda.ndaId}</div>
          
          <div class="header">
            <h1>NON-DISCLOSURE AGREEMENT</h1>
            <p><strong>This Nondisclosure Agreement ("Agreement") has been entered into on <u>${new Date().toLocaleDateString()}</u> by and between:</strong></p>
          </div>
          
          <div class="party-info">
            <p><strong>Party Disclosing Information (Disclosing Party):</strong></p>
            <p>Name: ${nda.companyName || 'TechGuard Solutions Inc.'}</p>
            <p>Mailing Address: ${nda.disclosingAddress || '123 Business Ave, Wilmington, DE 19801'}</p>
          </div>
          
          <div class="party-info">
            <p><strong>Party Receiving Information (Receiving Party):</strong></p>
            <p>Name: ${nda.signerName}</p>
            <p>Email: ${nda.signerEmail}</p>
            <p>Mailing Address: ${nda.receivingAddress || '[To be provided]'}</p>
          </div>
          
          <div class="party-info">
            <p><strong>Partner/Third Party:</strong></p>
            <p>Name: ${nda.partnerName}</p>
            <p>Email: ${nda.partnerEmail}</p>
          </div>
          
          <p style="margin: 20px 0;">For the purpose of preventing the unauthorized disclosure of Confidential Information as defined below. The parties agree to enter into a confidential relationship concerning the disclosure of certain proprietary and confidential information ("Confidential Information").</p>
          
          <div class="section">
            <div class="section-title">1. DEFINITION OF CONFIDENTIAL INFORMATION.</div>
            <div class="section-content">
              <p>For purposes of this Agreement, "Confidential Information" shall include all information or material that has or could have commercial value or other utility in the business in which Disclosing Party is engaged. This includes, but is not limited to:</p>
              <ul>
                <li>Source code, algorithms, and software architecture</li>
                <li>Customer lists, contracts, and pricing information</li>
                <li>Security protocols and encryption methods</li>
                <li>Financial data and business plans</li>
                <li>Trade secrets and proprietary technology</li>
              </ul>
              <p style="margin-top: 10px;">If Confidential Information is in written form, the Disclosing Party shall label or stamp the materials with the word "Confidential" or some similar warning. If Confidential Information is transmitted orally, the Disclosing Party shall promptly provide writing indicating that such oral communication constituted Confidential Information.</p>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">2. EXCLUSIONS FROM CONFIDENTIAL INFORMATION.</div>
            <div class="section-content">
              <p>Receiving Party's obligations under this Agreement do not extend to information that is:</p>
              <ul>
                <li>(a) publicly known at the time of disclosure or subsequently becomes publicly known through no fault of the Receiving Party;</li>
                <li>(b) discovered or created by the Receiving Party before disclosure by Disclosing Party;</li>
                <li>(c) learned by the Receiving Party through legitimate means other than from the Disclosing Party or Disclosing Party's representatives; or</li>
                <li>(d) disclosed by Receiving Party with Disclosing Party's prior written approval.</li>
              </ul>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">3. OBLIGATIONS OF RECEIVING PARTY.</div>
            <div class="section-content">
              <p>Receiving Party shall hold and maintain the Confidential Information in strictest confidence for the sole and exclusive benefit of the Disclosing Party. Receiving Party shall carefully restrict access to Confidential Information to employees, contractors and third parties as is reasonably required and shall require those persons to sign nondisclosure restrictions at least as protective as those in this Agreement.</p>
              <p style="margin-top: 10px;">Receiving Party shall not, without the prior written approval of Disclosing Party, use for Receiving Party's benefit, publish, copy, or otherwise disclose to others, or permit the use by others for their benefit or to the detriment of Disclosing Party, any Confidential Information.</p>
              <p style="margin-top: 10px;">Receiving Party shall return to Disclosing Party any and all records, notes, and other written, printed, or tangible materials in its possession pertaining to Confidential Information immediately if Disclosing Party requests it in writing.</p>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">4. TIME PERIODS.</div>
            <div class="section-content">
              <p>The nondisclosure provisions of this Agreement shall survive the termination of this Agreement and Receiving Party's duty to hold Confidential Information in confidence shall remain in effect until the Confidential Information no longer qualifies as a trade secret or until Disclosing Party sends Receiving Party written notice releasing Receiving Party from this Agreement, whichever occurs first. This Agreement expires on <strong>${new Date(nda.expirationDate).toLocaleDateString()}</strong>.</p>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">5. RELATIONSHIP.</div>
            <div class="section-content">
              <p>Nothing contained in this Agreement shall be deemed to constitute either party a partner, joint venture or employee of the other party for any purpose.</p>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">6. SEVERABILITY.</div>
            <div class="section-content">
              <p>If a court finds any provision of this Agreement invalid or unenforceable, the remainder of this Agreement shall be interpreted so as best to affect the intent of the parties.</p>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">7. INTEGRATION.</div>
            <div class="section-content">
              <p>This Agreement expresses the complete understanding of the parties with respect to the subject matter and supersedes all prior proposals, agreements, representations, and understandings. This Agreement may not be amended except in writing signed by both parties.</p>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">8. WAIVER.</div>
            <div class="section-content">
              <p>The failure to exercise any right provided in this Agreement shall not be a waiver of prior or subsequent rights.</p>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">9. NOTICE OF IMMUNITY.</div>
            <div class="section-content">
              <p>Employee is provided notice that an individual shall not be held criminally or civilly liable under any federal or state trade secret law for the disclosure of a trade secret that is made (i) in confidence to a federal, state, or local government official, either directly or indirectly, or to an attorney; and (ii) solely for the purpose of reporting or investigating a suspected violation of law; or is made in a complaint or other document filed in a lawsuit or other proceeding, if such filing is made under seal.</p>
              <p style="margin-top: 10px;">An individual who files a lawsuit for retaliation by an employer for reporting a suspected violation of law may disclose the trade secret to the attorney of the individual and use the trade secret information in the court proceeding, if the individual (i) files any document containing the trade secret under seal; and (ii) does not disclose the trade secret, except pursuant to court order.</p>
            </div>
          </div>
          
          <div class="signature-line">
            <div class="signature-box">
              <div class="signature">_________________________</div>
              <div><strong>DISCLOSING PARTY</strong></div>
              <div>Signature</div>
              <div style="margin-top: 15px;">_________________________</div>
              <div>Typed or Printed Name: ${nda.companyName || 'TechGuard Solutions Inc.'}</div>
              <div style="margin-top: 15px;">_________________________</div>
              <div>Date: ${new Date().toLocaleDateString()}</div>
            </div>
            <div class="signature-box">
              <div class="signature">_________________________</div>
              <div><strong>RECEIVING PARTY</strong></div>
              <div>Signature</div>
              <div style="margin-top: 15px;">_________________________</div>
              <div>Typed or Printed Name: ${nda.signerName}</div>
              <div style="margin-top: 15px;">_________________________</div>
              <div>Date: ${new Date().toLocaleDateString()}</div>
            </div>
          </div>
          
          <p style="margin-top: 30px; font-size: 12px;">This Agreement and each party's obligations shall be binding on the representatives, assigns and successors of such party. Each party has signed this Agreement through its authorized representative.</p>
          
          <div class="footer">
            <p>Generated by NDA Management System | NDA ID: ${nda.ndaId}</p>
            <p>This document is legally binding and electronically tracked</p>
          </div>
        </div>
        
        <div class="no-print" style="text-align: center; margin-top: 20px; padding: 15px; background: #f3f4f6;">
          <p style="font-size: 12px;">💡 Press <strong>Ctrl+P</strong> (or Cmd+P on Mac) then select <strong>"Save as PDF"</strong> to download this document.</p>
        </div>
      </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const printWindow = window.open(url, '_blank');
    
    setTimeout(() => {
      if (printWindow) {
        printWindow.print();
      }
    }, 500);
  };

  const getStatusBadge = (status, expirationDate) => {
    if (status === 'signed') {
      const daysLeft = Math.ceil((new Date(expirationDate) - new Date()) / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) return { text: 'EXPIRED', color: '#dc2626', bg: '#fee2e2' };
      if (daysLeft < 30) return { text: 'EXPIRING SOON', color: '#ea580c', bg: '#ffedd5' };
      return { text: 'SIGNED', color: '#16a34a', bg: '#dcfce7' };
    }
    return { text: 'PENDING', color: '#d97706', bg: '#fef3c7' };
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f3f4f6' }}>
      <nav style={{ background: '#1e3c72', color: 'white', padding: '16px 24px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 'bold' }}>📄 NDA MANAGEMENT SYSTEM</h1>
            <p style={{ fontSize: '12px', opacity: 0.8 }}>Generate, Store & Track Non-Disclosure Agreements</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span>Welcome, {user.displayName || user.email}</span>
            <button onClick={() => auth.signOut()} style={{ background: '#dc2626', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>LOGOUT</button>
          </div>
        </div>
      </nav>
      
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
          <button onClick={() => setShowNewNdaForm(true)} style={{ background: '#1e3c72', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>+ REQUEST NEW NDA</button>
          <button onClick={() => setShowCompliance(!showCompliance)} style={{ background: '#4b5563', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>⚖️ COMPLIANCE INFO</button>
        </div>

        {showCompliance && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', marginBottom: '24px', border: '2px solid #1e3c72' }}>
            <h3 style={{ color: '#1e3c72', marginBottom: '16px' }}>⚖️ LEGAL COMPLIANCE INFORMATION</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              <div><h4>📌 What is an NDA?</h4><p style={{ fontSize: '14px', color: '#666' }}>A Non-Disclosure Agreement legally binds parties to protect confidential information and trade secrets.</p></div>
              <div><h4>🔒 Legal Validity</h4><p style={{ fontSize: '14px', color: '#666' }}>Electronic signatures valid under E-SIGN Act. Timestamped signatures provide legal proof.</p></div>
              <div><h4>🛡️ Data Privacy</h4><p style={{ fontSize: '14px', color: '#666' }}>AES-256 encryption for stored data. TLS 1.3 for data in transit.</p></div>
              <div><h4>👤 Employee Obligations</h4><p style={{ fontSize: '14px', color: '#666' }}>Maintain confidentiality. Return materials upon termination. Report unauthorized disclosure.</p></div>
            </div>
          </div>
        )}

        <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ background: '#1e3c72', color: 'white', padding: '12px 16px' }}><h3>📋 NDA RECORDS</h3></div>
          
          {ndas.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#6b7280' }}>No NDAs yet. Click "Request New NDA" to get started.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                  <tr><th style={{ padding: '12px', textAlign: 'left' }}>NDA TITLE</th><th style={{ padding: '12px', textAlign: 'left' }}>TYPE</th><th style={{ padding: '12px', textAlign: 'left' }}>CREATED</th><th style={{ padding: '12px', textAlign: 'left' }}>STATUS</th><th style={{ padding: '12px', textAlign: 'left' }}>EXPIRY</th><th style={{ padding: '12px', textAlign: 'left' }}>ACTIONS</th></tr>
                </thead>
                <tbody>
                  {ndas.map((nda) => {
                    const statusBadge = getStatusBadge(nda.status, nda.expirationDate);
                    return (
                      <tr key={nda.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td style={{ padding: '12px', fontWeight: '500' }}>{nda.ndaId}</td>
                        <td style={{ padding: '12px' }}>Partner NDA</td>
                        <td style={{ padding: '12px', fontSize: '14px' }}>{new Date(nda.generatedDate).toLocaleDateString()}</td>
                        <td style={{ padding: '12px' }}><span style={{ background: statusBadge.bg, color: statusBadge.color, padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>{statusBadge.text}</span></td>
                        <td style={{ padding: '12px', fontSize: '14px' }}>{new Date(nda.expirationDate).toLocaleDateString()}</td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button onClick={() => downloadPDF(nda)} style={{ background: '#4b5563', color: 'white', padding: '4px 12px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>📄 PDF</button>
                            {nda.status !== 'signed' && <button onClick={() => signNDA(nda.id)} style={{ background: '#16a34a', color: 'white', padding: '4px 12px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>✍️ SIGN</button>}
                            {nda.status === 'signed' && <span style={{ color: '#16a34a', fontSize: '12px', padding: '4px 12px' }}>✓ SIGNED</span>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', marginTop: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ background: '#1e3c72', color: 'white', padding: '12px 16px' }}><h3>✍️ SIGNATORIES</h3></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                <tr><th style={{ padding: '12px', textAlign: 'left' }}>NAME</th><th style={{ padding: '12px', textAlign: 'left' }}>ROLE</th><th style={{ padding: '12px', textAlign: 'left' }}>EMAIL</th><th style={{ padding: '12px', textAlign: 'left' }}>STATUS</th><th style={{ padding: '12px', textAlign: 'left' }}>ACTIONS</th></tr>
              </thead>
              <tbody>
                {ndas.map((nda) => (
                  <tr key={nda.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '12px' }}>{nda.partnerName}</td>
                    <td style={{ padding: '12px' }}>Business Partner</td>
                    <td style={{ padding: '12px', fontSize: '14px' }}>{nda.partnerEmail}</td>
                    <td style={{ padding: '12px' }}><span style={{ background: nda.status === 'signed' ? '#dcfce7' : '#fef3c7', color: nda.status === 'signed' ? '#16a34a' : '#d97706', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>{nda.status === 'signed' ? 'SIGNED' : 'PENDING'}</span></td>
                    <td style={{ padding: '12px' }}>{nda.status !== 'signed' && <button onClick={() => signNDA(nda.id)} style={{ background: '#16a34a', color: 'white', padding: '4px 12px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>Send Reminder</button>}</td>
                  </tr>
                ))}
                {ndas.length === 0 && <tr><td colSpan="5" style={{ padding: '48px', textAlign: 'center', color: '#6b7280' }}>No signatories yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showNewNdaForm && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '12px', padding: '32px', width: '90%', maxWidth: '500px', maxHeight: '80vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '16px' }}>Generate New NDA</h3>
            <label style={{ fontSize: '12px', color: '#666', display: 'block' }}>Partner/Company Name *</label>
            <input type="text" placeholder="Partner/Company Name" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', marginBottom: '12px' }} />
            <label style={{ fontSize: '12px', color: '#666', display: 'block' }}>Partner Email *</label>
            <input type="email" placeholder="Partner Email" value={partnerEmail} onChange={(e) => setPartnerEmail(e.target.value)} style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', marginBottom: '12px' }} />
            <label style={{ fontSize: '12px', color: '#666', display: 'block' }}>Disclosing Party Address (Company)</label>
            <input type="text" placeholder="123 Business Ave, City, State, ZIP" value={disclosingAddress} onChange={(e) => setDisclosingAddress(e.target.value)} style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', marginBottom: '12px' }} />
            <label style={{ fontSize: '12px', color: '#666', display: 'block' }}>Receiving Party Address (Your Address)</label>
            <input type="text" placeholder="Your address for the NDA" value={receivingAddress} onChange={(e) => setReceivingAddress(e.target.value)} style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', marginBottom: '20px' }} />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={generateNDA} disabled={loading} style={{ flex: 1, background: loading ? '#9ca3af' : '#1e3c72', color: 'white', padding: '12px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>{loading ? 'Generating...' : 'Generate NDA'}</button>
              <button onClick={() => setShowNewNdaForm(false)} style={{ flex: 1, background: '#dc2626', color: 'white', padding: '12px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};