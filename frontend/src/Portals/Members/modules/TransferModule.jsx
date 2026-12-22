import React, { useState } from 'react';
import { FaExchangeAlt, FaTimes, FaCheckCircle, FaSearch, FaCheck, FaInfoCircle, FaExclamationTriangle } from 'react-icons/fa';

const API_BASE_URL = `${import.meta.env.VITE_API_URL || '/api/v1'}/transfers`;


const TransferModule = ({ onClose }) => {
  const [tab, setTab] = useState('new_request'); // 'new_request' or 'track_status'
  const [submitting, setSubmitting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Form state matching Django REST / DB Transfer model fields
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    full_name: '',
    phone_number: '',
    transfer_type: 'Incoming Transfer',
    church_name: '',
    clerk_contact: '',
    baptism_date: '',
    second_reading_availability: 'Yes'
  });

  // Track status state
  const [searchPhone, setSearchPhone] = useState('');
  const [trackedRequest, setTrackedRequest] = useState(null);

  // Workflow stages matching church clerk transfer process
  const workflowStages = [
    { key: 'ACMS', label: 'ACMS Initiation', desc: 'Transfer record entered in Adventist Church Management System' },
    { key: 'BOARD', label: 'Church Board Review', desc: 'Tabled before Newlife SDA Church Board' },
    { key: 'FIRST_READING', label: 'First Reading', desc: 'Read during Sabbath Divine Service' },
    { key: 'SECOND_READING', label: 'Second Reading & Vote', desc: 'Voted by congregation' },
    { key: 'COMPLETE', label: 'Transfer Completed', desc: 'Official certificate issued & register updated' }
  ];

  // Helper to map backend stage strings to stage index
  const getStageIndex = (stageString) => {
    if (!stageString) return 0;
    const lower = stageString.toLowerCase();
    if (lower.includes('complete') || lower.includes('certificate')) return 4;
    if (lower.includes('second')) return 3;
    if (lower.includes('first')) return 2;
    if (lower.includes('board')) return 1;
    return 0; // Default to ACMS Initiation / Initiated
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          stage: 'ACMS Initiation'
        })
      });

      if (response.ok) {
        setSuccessMessage('Transfer request submitted successfully and logged in the system!');
        setTimeout(() => {
          setSuccessMessage('');
          onClose();
        }, 2000);
      } else {
        const errorData = await response.json();
        setErrorMessage(errorData.detail || 'Failed to submit request. Please verify your details.');
      }
    } catch (err) {
      setErrorMessage('Network error: Unable to connect to the Church Clerk database server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSearch = async (e) => {
    e.preventDefault();
    setSearching(true);
    setErrorMessage('');
    setTrackedRequest(null);

    try {
      const response = await fetch(`${API_BASE_URL}/track/?phone=${encodeURIComponent(searchPhone)}`);
      
      if (response.ok) {
        const data = await response.json();
        // If API returns an array, pick the latest record; otherwise use the returned object
        const result = Array.isArray(data) ? data[0] : data;
        
        if (result) {
          setTrackedRequest({
            name: result.full_name || result.name,
            type: result.transfer_type || result.type,
            church: result.church_name || result.church,
            stage: result.stage || 'ACMS Initiation',
            currentStageIndex: getStageIndex(result.stage)
          });
        } else {
          setErrorMessage('No active transfer request found for this phone number.');
        }
      } else {
        setErrorMessage('No transfer record found for the provided phone number.');
      }
    } catch (err) {
      setErrorMessage('Network error: Could not reach the tracking server.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative text-slate-800 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-5 right-5 p-2.5 rounded-xl bg-slate-200/70 hover:bg-slate-300 text-slate-600 hover:text-slate-900 transition text-sm"
        >
          <FaTimes className="text-base" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <div className="p-3.5 rounded-xl bg-blue-100/70 text-blue-700 border border-blue-200/60">
            <FaExchangeAlt className="text-xl" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Membership Transfer Desk</h3>
          </div>
        </div>

        {/* Tab Toggle */}
        <div className="flex bg-slate-200/70 p-1.5 rounded-xl mb-6 border border-slate-300/60 text-sm font-semibold">
          <button 
            onClick={() => { setTab('new_request'); setErrorMessage(''); }} 
            className={`flex-1 py-2.5 rounded-lg transition ${tab === 'new_request' ? 'bg-slate-100 text-blue-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Submit Transfer Request
          </button>
          <button 
            onClick={() => { setTab('track_status'); setErrorMessage(''); }} 
            className={`flex-1 py-2.5 rounded-lg transition ${tab === 'track_status' ? 'bg-slate-100 text-blue-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Track Request Stage
          </button>
        </div>

        {successMessage && (
          <div className="mb-6 p-4 bg-emerald-100/80 border border-emerald-300 text-emerald-900 rounded-xl flex items-center gap-3 font-semibold text-sm">
            <FaCheckCircle className="text-emerald-700 text-lg shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 p-4 bg-rose-100/80 border border-rose-300 text-rose-900 rounded-xl flex items-center gap-3 font-semibold text-sm">
            <FaExclamationTriangle className="text-rose-700 text-lg shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* TAB 1: FORM SUBMISSION */}
        {tab === 'new_request' && (
          <form onSubmit={handleSubmit} className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Full Name</label>
                <input 
                  type="text" 
                  required 
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  placeholder="e.g. Kepha Nyanchoka"
                  className="w-full bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Phone Number</label>
                <input 
                  type="tel" 
                  required 
                  value={formData.phone_number}
                  onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                  placeholder="0723000000"
                  className="w-full bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Transfer Type</label>
                <select 
                  value={formData.transfer_type}
                  onChange={(e) => setFormData({...formData, transfer_type: e.target.value})}
                  className="w-full bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
                >
                  <option value="Incoming Transfer">Incoming Transfer (Joining Newlife)</option>
                  <option value="Outgoing Transfer">Outgoing Transfer (Leaving Newlife)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Church Name & District</label>
                <input 
                  type="text" 
                  required 
                  value={formData.church_name}
                  onChange={(e) => setFormData({...formData, church_name: e.target.value})}
                  placeholder="e.g. Kahawa Garrison - ENBO"
                  className="w-full bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Church Clerk Contact</label>
                <input 
                  type="text" 
                  value={formData.clerk_contact}
                  onChange={(e) => setFormData({...formData, clerk_contact: e.target.value})}
                  placeholder="Phone or Email"
                  className="w-full bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Date of Baptism</label>
                <input 
                  type="date" 
                  value={formData.baptism_date}
                  onChange={(e) => setFormData({...formData, baptism_date: e.target.value})}
                  className="w-full bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1.5">Availability During Second Reading</label>
              <select 
                value={formData.second_reading_availability}
                onChange={(e) => setFormData({...formData, second_reading_availability: e.target.value})}
                className="w-full bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
              >
                <option value="Yes">Yes - Will be physically present</option>
                <option value="No">No - Unable to attend physically</option>
                <option value="Remote / Online">Remote / Joining online</option>
              </select>
            </div>

            

            <div className="pt-3 flex justify-end gap-3">
              <button 
                type="button" 
                onClick={onClose} 
                className="px-5 py-2.5 rounded-xl bg-slate-200/80 text-slate-700 hover:bg-slate-300 font-semibold text-sm transition"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={submitting} 
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-50"
              >
                {submitting ? 'Sending...' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: STAGE TRACKER */}
        {tab === 'track_status' && (
          <div className="space-y-6 text-sm">
            <form onSubmit={handleTrackSearch} className="flex gap-3">
              <input 
                type="tel" 
                required 
                placeholder="Enter your phone number..." 
                value={searchPhone}
                onChange={(e) => setSearchPhone(e.target.value)}
                className="flex-1 bg-slate-100 border border-slate-300/80 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-50 transition"
              />
              <button 
                type="submit" 
                disabled={searching}
                className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl flex items-center gap-2 transition shadow-sm disabled:opacity-50"
              >
                <FaSearch /> {searching ? 'Searching...' : 'Track'}
              </button>
            </form>

            {trackedRequest && (
              <div className="p-5 bg-slate-100/90 border border-slate-300/70 rounded-xl space-y-5">
                <div className="flex justify-between items-center border-b border-slate-300/80 pb-3.5">
                  <div>
                    <h4 className="text-base font-bold text-slate-900">{trackedRequest.name}</h4>
                    <p className="text-sm text-slate-600">{trackedRequest.type} • {trackedRequest.church}</p>
                  </div>
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider rounded-lg border border-blue-200">
                    {trackedRequest.stage}
                  </span>
                </div>

                {/* Progress Stepper */}
                <div className="space-y-4">
                  {workflowStages.map((stage, idx) => {
                    const isDone = idx < trackedRequest.currentStageIndex;
                    const isCurrent = idx === trackedRequest.currentStageIndex;

                    return (
                      <div key={stage.key} className="flex items-start gap-3.5">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                          isDone ? 'bg-emerald-600 text-white' :
                          isCurrent ? 'bg-blue-600 text-white ring-4 ring-blue-100' :
                          'bg-slate-300 text-slate-600 border border-slate-400/50'
                        }`}>
                          {isDone ? <FaCheck /> : idx + 1}
                        </div>
                        <div>
                          <p className={`text-sm font-bold ${isCurrent ? 'text-blue-700' : isDone ? 'text-slate-900' : 'text-slate-500'}`}>
                            {stage.label}
                          </p>
                          <p className="text-xs text-slate-600">{stage.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default TransferModule;