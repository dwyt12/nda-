import { useState, useEffect } from 'react';
import { auth, db, storage } from '../firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { NDADocument } from './NDATemplate';

export const EmployeeDashboard = ({ user }) => {
  const [ndas, setNdas] = useState([]);
  const [showNewNdaForm, setShowNewNdaForm] = useState(false);
  const [partnerName, setPartnerName] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');

  useEffect(() => {
    fetchMyNDAs();
  }, []);

  const fetchMyNDAs = async () => {
    const q = query(
      collection(db, 'ndas'),
      where('signerEmail', '==', user.email),
      orderBy('generatedDate', 'desc')
    );
    const querySnapshot = await getDocs(q);
    const ndaList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setNdas(ndaList);
  };

  const generateNDA = async () => {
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
      generatedDate: new Date().toISOString(),
      expirationDate: expirationDate.toISOString(),
      status: 'pending',
      statusHistory: [{ status: 'generated', timestamp: new Date().toISOString() }]
    };
    
    const docRef = await addDoc(collection(db, 'ndas'), ndaData);
    setShowNewNdaForm(false);
    fetchMyNDAs();
    
    alert(`NDA ${ndaId} generated successfully! Please sign it using the button below.`);
  };

  const signNDA = async (ndaId) => {
    await updateDoc(doc(db, 'ndas', ndaId), {
      status: 'signed',
      signedAt: new Date().toISOString(),
      signatureIp: await fetch('https://api.ipify.org?format=json').then(r => r.json()).then(d => d.ip)
    });
    fetchMyNDAs();
    alert('NDA signed successfully!');
  };

  const getStatusColor = (status, expirationDate) => {
    if (status === 'signed') {
      const expDate = new Date(expirationDate);
      const daysLeft = Math.ceil((expDate - new Date()) / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) return 'bg-red-100 text-red-800';
      if (daysLeft < 30) return 'bg-yellow-100 text-yellow-800';
      return 'bg-green-100 text-green-800';
    }
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary">NDA Management System</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">Welcome, {user.displayName || user.email}</span>
            <button 
              onClick={() => auth.signOut()}
              className="text-red-600 hover:text-red-800"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header Actions */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">My NDAs</h2>
          <button 
            onClick={() => setShowNewNdaForm(true)}
            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            + Request New NDA
          </button>
        </div>
        
        {/* New NDA Form Modal */}
        {showNewNdaForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-xl font-bold mb-4">Generate New NDA</h3>
              <input
                type="text"
                placeholder="Partner/Company Name"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                className="w-full px-3 py-2 border rounded mb-3"
              />
              <input
                type="email"
                placeholder="Partner Email"
                value={partnerEmail}
                onChange={(e) => setPartnerEmail(e.target.value)}
                className="w-full px-3 py-2 border rounded mb-4"
              />
              <div className="flex gap-3">
                <button 
                  onClick={generateNDA}
                  className="flex-1 bg-primary text-white py-2 rounded"
                >
                  Generate
                </button>
                <button 
                  onClick={() => setShowNewNdaForm(false)}
                  className="flex-1 border border-gray-300 py-2 rounded"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* NDAs List */}
        <div className="grid gap-4">
          {ndas.map((nda) => (
            <div key={nda.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg">{nda.ndaId}</h3>
                  <p className="text-gray-600 text-sm">
                    Partner: {nda.partnerName} ({nda.partnerEmail})
                  </p>
                  <p className="text-gray-600 text-sm">
                    Generated: {new Date(nda.generatedDate).toLocaleDateString()}
                  </p>
                  <p className="text-gray-600 text-sm">
                    Expires: {new Date(nda.expirationDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(nda.status, nda.expirationDate)}`}>
                    {nda.status === 'signed' ? 'Signed' : 'Pending Signature'}
                  </span>
                </div>
              </div>
              
              <div className="flex gap-3 mt-4">
                <PDFDownloadLink
                  document={<NDADocument 
                    employeeName={nda.signerName}
                    employeeEmail={nda.signerEmail}
                    companyName={nda.companyName}
                    expirationDate={new Date(nda.expirationDate).toLocaleDateString()}
                    ndaId={nda.ndaId}
                  />}
                  fileName={`NDA_${nda.ndaId}.pdf`}
                >
                  {({ loading }) => (
                    <button className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700">
                      {loading ? 'Loading...' : '📄 Download PDF'}
                    </button>
                  )}
                </PDFDownloadLink>
                
                {nda.status !== 'signed' && (
                  <button 
                    onClick={() => signNDA(nda.id)}
                    className="bg-success text-white px-4 py-2 rounded hover:bg-green-700"
                  >
                    ✍️ Sign NDA
                  </button>
                )}
                
                {nda.status === 'signed' && (
                  <button className="text-gray-500 px-4 py-2 border rounded">
                    ✓ Signed on {new Date(nda.signedAt).toLocaleDateString()}
                  </button>
                )}
              </div>
            </div>
          ))}
          
          {ndas.length === 0 && (
            <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
              No NDAs yet. Click "Request New NDA" to get started.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};