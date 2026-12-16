import React, { useState, useEffect } from 'react';
import { FaBaby, FaCalendarAlt, FaTimes, FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';
import API from '../../../api/api';

const ChildDedicationModule = ({ onClose }) => {
  const [upcomingDates, setUpcomingDates] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    child_name: '',
    father_name: '',
    mother_name: '',
    dob: '',
    phone: '',
    email: '',
    dedication_date: '',
  });

  useEffect(() => {
    // Fetch upcoming dedication dates or set defaults
    API.get('/child-dedications/schedules/')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : (res.data.results || []);
        setUpcomingDates(data);
        if (data.length > 0 && data[0].scheduled_date) {
          setFormData((prev) => ({ ...prev, dedication_date: data[0].scheduled_date }));
        }
      })
      .catch(() => {
        const fallback = [
          { id: 1, date: '2026-11-14', title: 'Mid-Month November Sabbath Dedication' },
          { id: 2, date: '2026-12-12', title: 'End of Year Sabbath Dedication' },
        ];
        setUpcomingDates(fallback);
        setFormData((prev) => ({ ...prev, dedication_date: fallback[0].date }));
      });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await API.post('/child-dedications/', formData);
      setSuccessMessage('Child dedication request submitted successfully to the Church Clerk desk!');
      setTimeout(() => {
        setSuccessMessage('');
        if (onClose) onClose();
      }, 2000);
    } catch (err) {
      console.error('Submission error:', err);
      setErrorMessage(err.response?.data?.detail || 'Failed to submit dedication request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative text-slate-800 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition cursor-pointer"
        >
          <FaTimes className="text-sm" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-pink-100 text-pink-600 border border-pink-200 text-xl">
            <FaBaby />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Child Dedication Service</h3>
            <p className="text-xs text-slate-500 mt-0.5">Register your child for an upcoming dedication Sabbath</p>
          </div>
        </div>

        {/* Display Upcoming Scheduled Dates */}
        <div className="mb-6 p-4 bg-pink-50 border border-pink-200 rounded-xl">
          <div className="flex items-center gap-2 text-pink-700 font-bold text-xs mb-2">
            <FaCalendarAlt />
            <span>Upcoming Scheduled Dedication Dates:</span>
          </div>
          {upcomingDates.length > 0 ? (
            <div className="space-y-1.5">
              {upcomingDates.map((d) => (
                <div key={d.id || d.scheduled_date} className="text-xs text-slate-700 flex justify-between items-center bg-white p-2.5 rounded-lg border border-pink-100 shadow-xs">
                  <span className="font-semibold">{d.title || d.name || 'Sabbath Service Dedication'}</span>
                  <span className="font-mono bg-pink-100 text-pink-700 px-2.5 py-1 rounded text-[11px] font-bold">
                    {d.scheduled_date || d.date}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No scheduled upcoming dates posted yet. You can submit your preferred date below.</p>
          )}
        </div>

        {/* Alerts */}
        {successMessage && (
          <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2.5 font-bold text-xs">
            <FaCheckCircle className="text-emerald-600 text-base shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2.5 font-bold text-xs">
            <FaExclamationCircle className="text-rose-600 text-base shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
          <div>
            <label className="block text-slate-700 mb-1 font-bold">Child's Full Name *</label>
            <input 
              type="text" 
              required 
              value={formData.child_name}
              onChange={(e) => setFormData({ ...formData, child_name: e.target.value })}
              placeholder="e.g. Baby Samuel Mwangi"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-pink-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1 font-bold">Father's Full Name *</label>
              <input 
                type="text" 
                required 
                value={formData.father_name}
                onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                placeholder="Father's Name"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-pink-500 transition"
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1 font-bold">Mother's Full Name *</label>
              <input 
                type="text" 
                required 
                value={formData.mother_name}
                onChange={(e) => setFormData({ ...formData, mother_name: e.target.value })}
                placeholder="Mother's Name"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-pink-500 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1 font-bold">Child's Date of Birth *</label>
              <input 
                type="date" 
                required 
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-pink-500 transition"
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1 font-bold">Parent Phone Number *</label>
              <input 
                type="tel" 
                required 
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+254 700 000 000"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-pink-500 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1 font-bold">Parent Email (Optional)</label>
              <input 
                type="email" 
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="parent@example.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-pink-500 transition"
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1 font-bold">Target Dedication Date *</label>
              <input 
                type="date" 
                required 
                value={formData.dedication_date}
                onChange={(e) => setFormData({ ...formData, dedication_date: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-pink-500 transition"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2.5 border-t border-slate-100 mt-5">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={submitting} 
              className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold transition shadow-xs cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Register Child'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChildDedicationModule;