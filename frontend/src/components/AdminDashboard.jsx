import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { collection, getDocs, updateDoc, doc, query, orderBy, deleteDoc } from 'firebase/firestore';

export const AdminDashboard = ({ user }) => {
  const [ndas, setNdas] = useState([]);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchAllNDAs();
    fetchUsers();
  }, []);

  const fetchAllNDAs = async () => {
    const q = query(collection(db, 'ndas'), orderBy('generatedDate', 'desc'));
    const querySnapshot = await getDocs(q);
    const ndaList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setNdas(ndaList);
  };

  const fetchUsers = async () => {
    const querySnapshot = await getDocs(collection(db, 'users'));
    const userList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setUsers(userList);
  };

  const revokeNDA = async (ndaId) => {
    if (window.confirm('Are you sure you want to revoke this NDA?')) {
      await updateDoc(doc(db, 'ndas', ndaId), {
        status: 'revoked',
        revokedAt: new Date().toISOString(),
        revokedBy: user.email
      });
      fetchAllNDAs();
    }
  };

  const deleteNDA = async (ndaId) => {
    if (window.confirm('Permanently delete this NDA? This action cannot be undone.')) {
      await deleteDoc(doc(db, 'ndas', ndaId));
      fetchAllNDAs();
    }
  };

  const filteredNDAs = ndas.filter(nda => {
    if (filter === 'all') return true;
    if (filter === 'pending') return nda.status === 'pending';
    if (filter === 'signed') return nda.status === 'signed';
    if (filter === 'expired') return new Date(nda.expirationDate) < new Date();
    return true;
  });

  const stats = {
    total: ndas.length,
    signed: ndas.filter(n => n.status === 'signed').length,
    pending: ndas.filter(n => n.status === 'pending').length,
    expired: ndas.filter(n => new Date(n.expirationDate) < new Date()).length
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">Admin: {user.email}</span>
            <button onClick={() => auth.signOut()} className="text-red-600 hover:text-red-800">
              Logout
            </button>
          </div>
        </div>
      </nav>
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Total NDAs</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Signed</p>
            <p className="text-2xl font-bold text-success">{stats.signed}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Pending</p>
            <p className="text-2xl font-bold text-warning">{stats.pending}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Expired</p>
            <p className="text-2xl font-bold text-danger">{stats.expired}</p>
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex gap-2 mb-4">
          <button 
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded ${filter === 'all' ? 'bg-primary text-white' : 'bg-gray-200'}`}
          >
            All
          </button>
          <button 
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded ${filter === 'pending' ? 'bg-primary text-white' : 'bg-gray-200'}`}
          >
            Pending
          </button>
          <button 
            onClick={() => setFilter('signed')}
            className={`px-4 py-2 rounded ${filter === 'signed' ? 'bg-primary text-white' : 'bg-gray-200'}`}
          >
            Signed
          </button>
          <button 
            onClick={() => setFilter('expired')}
            className={`px-4 py-2 rounded ${filter === 'expired' ? 'bg-primary text-white' : 'bg-gray-200'}`}
          >
            Expired
          </button>
        </div>
        
        {/* NDAs Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left p-3">NDA ID</th>
                <th className="text-left p-3">Signer</th>
                <th className="text-left p-3">Partner</th>
                <th className="text-left p-3">Generated</th>
                <th className="text-left p-3">Expires</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredNDAs.map((nda) => (
                <tr key={nda.id} className="border-b hover:bg-gray-50">
                  <td className="p-3 font-mono text-sm">{nda.ndaId}</td>
                  <td className="p-3">{nda.signerName}<br/><span className="text-xs text-gray-500">{nda.signerEmail}</span></td>
                  <td className="p-3">{nda.partnerName}</td>
                  <td className="p-3 text-sm">{new Date(nda.generatedDate).toLocaleDateString()}</td>
                  <td className="p-3 text-sm">{new Date(nda.expirationDate).toLocaleDateString()}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      nda.status === 'signed' ? 'bg-green-100 text-green-800' :
                      nda.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {nda.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button 
                        onClick={() => revokeNDA(nda.id)}
                        className="text-orange-600 hover:text-orange-800 text-sm"
                      >
                        Revoke
                      </button>
                      <button 
                        onClick={() => deleteNDA(nda.id)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Users Section */}
        <h3 className="text-xl font-bold mt-8 mb-4">Registered Users</h3>
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left p-3">Name</th>
                <th className="text-left p-3">Email</th>
                <th className="text-left p-3">Role</th>
                <th className="text-left p-3">Registered</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b">
                  <td className="p-3">{user.name}</td>
                  <td className="p-3">{user.email}</td>
                  <td className="p-3">{user.role || 'employee'}</td>
                  <td className="p-3">{new Date(user.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};