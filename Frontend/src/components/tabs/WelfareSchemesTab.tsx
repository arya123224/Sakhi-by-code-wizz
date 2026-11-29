import { useState, useEffect } from 'react';
import { Search, Filter, X, ExternalLink, FileText, Building2, MapPin, Users, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CURATED_GOVERNMENT_SCHEMES, type GovernmentScheme } from '../../data/curatedSchemes';

interface SchemeFilters {
  state?: string;
  category?: string;
  gender?: string;
  search?: string;
}

const INDIAN_STATES = [
  'All States',
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

const CATEGORIES = [
  'All Categories',
  'Agriculture', 'Education', 'Employment', 'Financial Assistance',
  'Health', 'Housing', 'Social Welfare', 'Women & Child Development',
  'Skill Development', 'Entrepreneur Support', 'Rural Development'
];

export function WelfareSchemesTab() {
  const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SchemeFilters>({
    state: 'All States',
    category: 'All Categories',
    gender: 'all',
    search: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedScheme, setSelectedScheme] = useState<GovernmentScheme | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchSchemes();
  }, [filters]);

  const getFilteredCuratedSchemes = () => {
    return CURATED_GOVERNMENT_SCHEMES.filter(scheme => {
      if (filters.state && filters.state !== 'All States') {
        const stateMatch = scheme.state.toLowerCase() === filters.state.toLowerCase() ||
          scheme.state.toLowerCase() === 'central' ||
          scheme.eligibilityState.some(s => s.toLowerCase() === filters.state?.toLowerCase());
        if (!stateMatch) return false;
      }
      if (filters.category && filters.category !== 'All Categories') {
        if (scheme.category.toLowerCase() !== filters.category.toLowerCase()) return false;
      }
      if (filters.gender && filters.gender !== 'all') {
        if (scheme.eligibilityGender !== 'all' && scheme.eligibilityGender !== filters.gender) return false;
      }
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const textMatch = scheme.name.toLowerCase().includes(query) ||
          scheme.description.toLowerCase().includes(query) ||
          scheme.benefits.toLowerCase().includes(query);
        if (!textMatch) return false;
      }
      return true;
    });
  };

  const fetchSchemes = async () => {
    setLoading(true);
    let loadedFromApi = false;

    try {
      const params = new URLSearchParams();
      if (filters.state && filters.state !== 'All States') {
        params.append('state', filters.state);
      }
      if (filters.category && filters.category !== 'All Categories') {
        params.append('category', filters.category);
      }
      if (filters.gender && filters.gender !== 'all') {
        params.append('gender', filters.gender);
      }
      if (filters.search) {
        params.append('search', filters.search);
      }
      params.append('limit', '50');

      const response = await fetch(`/api/welfare/schemes?${params}`, {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.schemes) && data.schemes.length > 0) {
          setSchemes(data.schemes);
          setTotal(data.total || data.schemes.length);
          loadedFromApi = true;
        }
      }
    } catch (error) {
      console.warn('Backend schemes API unavailable, falling back to curated catalog:', error);
    } finally {
      if (!loadedFromApi) {
        const fallback = getFilteredCuratedSchemes();
        setSchemes(fallback);
        setTotal(fallback.length);
      }
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setFilters(prev => ({ ...prev, search: value }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50">
      {/* Header */}
      <div className="bg-white border-b border-purple-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Government Schemes & Welfare
          </h1>
          <p className="text-gray-600">
            Discover {total} Indian government schemes and benefits you're eligible for
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search schemes by name, benefits, or keywords..."
              value={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-purple-200 focus:border-purple-400 focus:ring-2 focus:ring-purple-100 outline-none"
            />
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap gap-3">
            <select
              value={filters.state}
              onChange={(e) => setFilters(prev => ({ ...prev, state: e.target.value }))}
              className="px-4 py-2 rounded-lg border border-purple-200 focus:border-purple-400 outline-none bg-white"
            >
              {INDIAN_STATES.map(state => (
                <option key={state} value={state}>{state}</option>
              ))}
            </select>

            <select
              value={filters.category}
              onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
              className="px-4 py-2 rounded-lg border border-purple-200 focus:border-purple-400 outline-none bg-white"
            >
              {CATEGORIES.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <select
              value={filters.gender}
              onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
              className="px-4 py-2 rounded-lg border border-purple-200 focus:border-purple-400 outline-none bg-white"
            >
              <option value="all">All Genders</option>
              <option value="female">Women Only</option>
              <option value="male">Men Only</option>
            </select>

            {(filters.state !== 'All States' || filters.category !== 'All Categories' || filters.gender !== 'all' || filters.search) && (
              <button
                onClick={() => setFilters({ state: 'All States', category: 'All Categories', gender: 'all', search: '' })}
                className="px-4 py-2 rounded-lg bg-purple-100 text-purple-700 hover:bg-purple-200 flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-200 border-t-purple-600"></div>
            <p className="mt-4 text-gray-600">Loading schemes...</p>
          </div>
        )}

        {/* Results */}
        {!loading && schemes.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No schemes found</h3>
            <p className="text-gray-500">Try adjusting your filters or search terms</p>
          </div>
        )}

        {/* Scheme Cards */}
        {!loading && schemes.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {schemes.map((scheme) => (
              <motion.div
                key={scheme.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl border border-purple-100 hover:border-purple-300 hover:shadow-lg transition-all cursor-pointer overflow-hidden"
                onClick={() => setSelectedScheme(scheme)}
              >
                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900 mb-1 line-clamp-2">
                        {scheme.name}
                      </h3>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                          {scheme.category}
                        </span>
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                          {scheme.state}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-gray-600 line-clamp-3 mb-4">
                    {scheme.description}
                  </p>

                  {/* Ministry/Department */}
                  {(scheme.ministry || scheme.department) && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                      <Building2 className="w-3 h-3" />
                      <span className="line-clamp-1">
                        {scheme.ministry || scheme.department}
                      </span>
                    </div>
                  )}

                  {/* Eligibility Indicators */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {scheme.eligibilityGender !== 'all' && (
                      <span className="px-2 py-1 bg-pink-50 text-pink-700 rounded">
                        <Users className="w-3 h-3 inline mr-1" />
                        {scheme.eligibilityGender}
                      </span>
                    )}
                    {scheme.eligibilityBpl && (
                      <span className="px-2 py-1 bg-orange-50 text-orange-700 rounded">
                        BPL
                      </span>
                    )}
                    {scheme.eligibilityDisability && (
                      <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded">
                        PWD
                      </span>
                    )}
                  </div>

                  {/* Action */}
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <button className="text-purple-600 hover:text-purple-700 font-medium text-sm flex items-center gap-1">
                      View Details
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Scheme Detail Modal */}
      <AnimatePresence>
        {selectedScheme && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedScheme(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">Scheme Details</h2>
                <button
                  onClick={() => setSelectedScheme(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Title and Tags */}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    {selectedScheme.name}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                      {selectedScheme.category}
                    </span>
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                      {selectedScheme.state}
                    </span>
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                      {selectedScheme.beneficiaryType}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Description</h4>
                  <p className="text-gray-700">{selectedScheme.description}</p>
                </div>

                {/* Ministry/Department */}
                {(selectedScheme.ministry || selectedScheme.department) && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      Ministry/Department
                    </h4>
                    <p className="text-gray-700">
                      {selectedScheme.ministry || selectedScheme.department}
                    </p>
                  </div>
                )}

                {/* Benefits */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Benefits</h4>
                  <p className="text-gray-700 whitespace-pre-line">{selectedScheme.benefits}</p>
                </div>

                {/* Eligibility */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Eligibility</h4>
                  <p className="text-gray-700 whitespace-pre-line mb-3">{selectedScheme.eligibilityText}</p>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {selectedScheme.eligibilityAgeMin !== null && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <span className="font-medium">Min Age:</span>
                        <span>{selectedScheme.eligibilityAgeMin} years</span>
                      </div>
                    )}
                    {selectedScheme.eligibilityAgeMax !== null && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <span className="font-medium">Max Age:</span>
                        <span>{selectedScheme.eligibilityAgeMax} years</span>
                      </div>
                    )}
                    {selectedScheme.eligibilityGender !== 'all' && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <span className="font-medium">Gender:</span>
                        <span className="capitalize">{selectedScheme.eligibilityGender}</span>
                      </div>
                    )}
                    {selectedScheme.eligibilityIncomeMax !== null && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <span className="font-medium">Max Income:</span>
                        <span>?{selectedScheme.eligibilityIncomeMax.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Documents Required */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Documents Required
                  </h4>
                  <p className="text-gray-700 whitespace-pre-line">{selectedScheme.documentsRequired}</p>
                </div>

                {/* Application Process */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Application Process</h4>
                  <p className="text-gray-700 whitespace-pre-line">{selectedScheme.applicationProcess}</p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  {selectedScheme.applyUrl && (
                    <a
                      href={selectedScheme.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-purple-700 flex items-center justify-center gap-2"
                    >
                      Apply Now
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  {selectedScheme.officialUrl && (
                    <a
                      href={selectedScheme.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 border border-purple-300 text-purple-700 px-6 py-3 rounded-lg font-medium hover:bg-purple-50 flex items-center justify-center gap-2"
                    >
                      Official Source
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Last Updated */}
                <div className="text-xs text-gray-500 flex items-center gap-2">
                  <Calendar className="w-3 h-3" />
                  <span>
                    Data scraped on: {new Date(selectedScheme.scrapedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

