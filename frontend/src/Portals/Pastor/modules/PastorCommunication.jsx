import React, { useState, useEffect, useCallback } from 'react';
import API from '../../../api/api';
import {
  Download,
  Search,
  Calendar,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ExternalLink,
} from 'lucide-react';

const FALLBACK_THUMBNAIL = '/newlife church.jpeg';

const PastorCommunication = () => {
  // Data & State Management
  const [bulletins, setBulletins] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('2026');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modal & PDF Preview State
  const [selectedBulletin, setSelectedBulletin] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // --- HELPERS ---
  const getBulletinId = (b) => b.id ?? b._id;
  const getSabbathDate = (b) => b.sabbath_date || b.sabbathDate || '';
  const getFileUrl = (b) => b.file_url || b.fileUrl || b.file || '';
  const getFileName = (b) => b.file_name || b.fileName || 'bulletin.pdf';
  const getFileSize = (b) => b.file_size || b.fileSize || '';
  const getThumbnailUrl = (b) =>
    b.thumbnail_url || b.thumbnailUrl || b.thumbnail || FALLBACK_THUMBNAIL;

  const formatDisplayDate = (rawDate) => {
    if (!rawDate) return 'Sabbath Bulletin';
    const parsed = new Date(`${rawDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return rawDate;
    return parsed.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getUploadedByLabel = (bulletin) => {
    const rawUser = bulletin.uploaded_by || bulletin.uploadedBy;
    if (typeof rawUser === 'object' && rawUser?.name) return rawUser.name;
    if (typeof rawUser === 'string' && rawUser.trim() && Number.isNaN(Number(rawUser))) {
      return rawUser;
    }
    return 'Church Clerk';
  };

  const revokeBlobUrl = (url) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  // --- PDF PREVIEW BLOB LOADER ---
  useEffect(() => {
    if (!selectedBulletin) {
      setPreviewUrl((prev) => {
        revokeBlobUrl(prev);
        return '';
      });
      setIsPreviewLoading(false);
      return;
    }

    let active = true;
    let objectUrl = '';

    const loadPdfPreview = async () => {
      const rawUrl = getFileUrl(selectedBulletin);
      if (!rawUrl) {
        setPreviewUrl('');
        setIsPreviewLoading(false);
        return;
      }

      setIsPreviewLoading(true);
      try {
        const res = await fetch(rawUrl, { credentials: 'include' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const blob = await res.blob();
        const isPdf = blob.type.includes('pdf') || rawUrl.toLowerCase().includes('.pdf');
        if (!isPdf) {
          throw new Error('Response is not a PDF');
        }

        objectUrl = URL.createObjectURL(blob);
        if (active) {
          setPreviewUrl(objectUrl);
        }
      } catch {
        if (active) {
          setPreviewUrl(rawUrl);
        }
      } finally {
        if (active) {
          setIsPreviewLoading(false);
        }
      }
    };

    loadPdfPreview();

    return () => {
      active = false;
      revokeBlobUrl(objectUrl);
    };
  }, [selectedBulletin]);

  // --- FETCH BULLETINS FROM API ---
  const fetchBulletins = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await API.get('/bulletins/', {
        params: {
          year: selectedYear || undefined,
          page_size: 100,
        },
      });
      const payload = response.data;
      const rows = Array.isArray(payload)
        ? payload
        : payload?.results || payload?.data || [];
      setBulletins(rows);
    } catch (err) {
      console.error('Failed to fetch bulletins:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    fetchBulletins();
  }, [fetchBulletins]);

  // Filter & Pagination Logic
  const filteredBulletins = bulletins.filter((b) => {
    const title = b.title || '';
    const sabbathDate = getSabbathDate(b);
    const matchesSearch =
      title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sabbathDate.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesYear = !selectedYear || sabbathDate.startsWith(selectedYear);
    return matchesSearch && matchesYear;
  });

  const totalPages = Math.ceil(filteredBulletins.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedBulletins = filteredBulletins.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-6 font-sans text-slate-800 antialiased">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Communication Hub
          </h1>
          
        </div>
      </div>

      {/* SEARCH & YEAR FILTER */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-96">
            <Search
              size={20}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search bulletin by title or date..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-base font-medium focus:outline-none focus:border-emerald-500 focus:bg-white transition"
            />
          </div>

          <select
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-base font-semibold rounded-lg px-4 py-2.5 focus:outline-none focus:border-emerald-500 transition cursor-pointer"
          >
            <option value="2026">2026 Bulletins</option>
            <option value="2025">2025 Bulletins</option>
            <option value="2024">2024 Bulletins</option>
            <option value="">All Years</option>
          </select>
        </div>

        <div className="text-sm font-medium text-slate-500">
          {filteredBulletins.length} {filteredBulletins.length === 1 ? 'bulletin' : 'bulletins'}
        </div>
      </div>

      {/* BULLETINS CARDS GRID (READ-ONLY) */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200/80 py-16 text-center text-slate-500">
          <div className="flex items-center justify-center gap-2.5">
            <Loader2 size={22} className="animate-spin text-emerald-600" />
            <span>Loading bulletins...</span>
          </div>
        </div>
      ) : paginatedBulletins.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {paginatedBulletins.map((bulletin) => {
            const id = getBulletinId(bulletin);
            const rawDate = getSabbathDate(bulletin);
            const fileUrl = getFileUrl(bulletin);
            const thumbUrl = encodeURI(getThumbnailUrl(bulletin));
            const fileSize = getFileSize(bulletin);
            const uploadedBy = getUploadedByLabel(bulletin);

            return (
              <article
                key={id}
                className="group bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col justify-between hover:border-emerald-500/60 hover:shadow-md transition"
              >
                <div>
                  <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                    <img
                      src={thumbUrl}
                      alt={bulletin.title || `Bulletin ${rawDate}`}
                      onError={(e) => {
                        if (
                          e.currentTarget.src !==
                          `${window.location.origin}${encodeURI(FALLBACK_THUMBNAIL)}`
                        ) {
                          e.currentTarget.src = FALLBACK_THUMBNAIL;
                        }
                      }}
                      className="h-full w-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                      <Calendar size={15} className="shrink-0" />
                      <span>{formatDisplayDate(rawDate)}</span>
                    </div>

                    <h2 className="font-bold text-slate-900 text-lg leading-snug line-clamp-2">
                      {bulletin.title || 'Sabbath Bulletin'}
                    </h2>

                    <p className="text-xs text-slate-500 truncate">
                      {getFileName(bulletin)}
                      {fileSize ? ` • ${fileSize}` : ''}
                    </p>

                    <p className="text-xs text-slate-400 truncate">By {uploadedBy}</p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedBulletin(bulletin)}
                    className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                    title="Preview Bulletin"
                  >
                    <Eye size={18} />
                  </button>

                  <a
                    href={fileUrl}
                    download={getFileName(bulletin)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-slate-500 hover:text-blue-700 hover:bg-slate-100 rounded-lg transition"
                    title="Download Document"
                  >
                    <Download size={18} />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 py-14 text-center text-slate-500">
          No Sabbath bulletins found for the selected filter.
        </div>
      )}

      {/* PAGINATION */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm font-medium text-slate-600">
        <div>
          Showing{' '}
          <span className="font-semibold text-slate-800">
            {filteredBulletins.length === 0 ? 0 : startIndex + 1}
          </span>{' '}
          to{' '}
          <span className="font-semibold text-slate-800">
            {Math.min(startIndex + itemsPerPage, filteredBulletins.length)}
          </span>{' '}
          of <span className="font-semibold text-slate-800">{filteredBulletins.length}</span>{' '}
          bulletins
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            className="p-2 bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
            className="p-2 bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100 transition cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* VIEW / PREVIEW BULLETIN MODAL */}
      {selectedBulletin && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full h-[85vh] border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-slate-900 p-4 px-6 flex items-center justify-between text-white shrink-0">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Sabbath Date: {formatDisplayDate(getSabbathDate(selectedBulletin))}
                </span>
                <h3 className="font-bold text-lg mt-0.5">{selectedBulletin.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBulletin(null)}
                className="text-slate-400 hover:text-white cursor-pointer p-1"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 bg-slate-100 relative">
              {isPreviewLoading ? (
                <div className="h-full flex items-center justify-center gap-2.5 text-slate-600">
                  <Loader2 size={22} className="animate-spin text-emerald-600" />
                  <span>Loading PDF preview...</span>
                </div>
              ) : (
                <iframe
                  src={previewUrl || getFileUrl(selectedBulletin)}
                  title={selectedBulletin.title || 'Bulletin Preview'}
                  className="w-full h-full border-none"
                />
              )}
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
              <a
                href={getFileUrl(selectedBulletin)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg text-sm transition"
              >
                <ExternalLink size={15} />
                <span>Open in New Tab</span>
              </a>
              <a
                href={getFileUrl(selectedBulletin)}
                download={getFileName(selectedBulletin)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2 px-4 rounded-lg text-sm transition"
              >
                <Download size={15} />
                <span>Download PDF</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PastorCommunication;
