import { ReactNode, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, XCircle, Search, Filter, Grid3X3, Table } from "lucide-react";

interface StateRainfallData {
  districts: any;
  failedDistricts: ReactNode;
  successfulDistricts: ReactNode;
  totalRecords: ReactNode;
  totalDistricts: ReactNode;
  state: string;
  statusCode: number;
  message: string;
  recordCount: number;
  data: any[];
}

interface RainfallApiResponse {
  totalStatesProcessed: number;
  successfulStates: number;
  failedStates: number;
  totalRainfallRecords: number;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  timestamp: string;
  stateData: StateRainfallData[];
}

const RainfallDashboard = () => {
  const [rainfallData, setRainfallData] = useState<any | null>(null);
  const [districtsByState, setDistrictsByState] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedState, setExpandedState] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [rainfallRes, districtsRes] = await Promise.all([
          fetch('/rainfall_all_states_districts_2025-09-26.json'),
          fetch('/districtsByState.json'),
        ]);
        if (!rainfallRes.ok) throw new Error('Failed to load rainfall data');
        if (!districtsRes.ok) throw new Error('Failed to load districts data');
        const rainfallJson = await rainfallRes.json();
        const districtsJson = await districtsRes.json();
        setRainfallData(rainfallJson);
        setDistrictsByState(districtsJson);
      } catch (err: any) {
        setError(err.message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const getStatusIcon = (statusCode: number) => {
    if (statusCode === 200) return <CheckCircle className="h-4 w-4 text-green-600" />;
    if (statusCode === 500) return <XCircle className="h-4 w-4 text-red-600" />;
    return <AlertCircle className="h-4 w-4 text-yellow-600" />;
  };

  const getStatusBadge = (statusCode: number) => {
    if (statusCode === 200) return <Badge variant="secondary" className="bg-green-100 text-green-800">Success</Badge>;
    if (statusCode === 500) return <Badge variant="destructive">No Data</Badge>;
    return <Badge variant="secondary">Unknown</Badge>;
  };

  // New: Helper for district status
  const getDistrictStatus = (district: any) => {
    if (district.statusCode === 200) return <Badge variant="secondary" className="bg-green-100 text-green-800">Success</Badge>;
    if (district.statusCode === 500) return <Badge variant="destructive">No Data</Badge>;
    return <Badge variant="secondary">Unknown</Badge>;
  };

  if (loading) return <div className="p-8 text-center">Loading rainfall data...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!rainfallData || !districtsByState) return null;

  // Merge rainfall data with districtsByState for display
  let states = Object.keys(districtsByState);
  // Filter states by search and status
  states = states.filter((stateName) => {
    const stateRain = rainfallData.stateData.find((s: any) => s.state === stateName);
    const matchesSearch = stateName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'success' && stateRain && stateRain.successfulDistricts > 0) ||
      (statusFilter === 'failed' && stateRain && stateRain.failedDistricts > 0);
    return matchesSearch && matchesStatus;
  });

  // Helper to get rainfall info for a district
  function getDistrictRainfall(stateName: string, districtName: string) {
    const stateObj = rainfallData.stateData.find((s: any) => s.state === stateName);
    if (!stateObj) return null;
    const districtObj = stateObj.districts.find((d: any) => d.district === districtName);
    return districtObj || null;
  }

  // Summary values
  const totalStates = rainfallData.totalStatesProcessed || states.length;
  const totalRecords = rainfallData.totalRainfallRecords || 0;
  // Calculate total successful and failed districts
  let totalSuccessful = 0, totalFailed = 0;
  if (rainfallData.stateData) {
    rainfallData.stateData.forEach((s: any) => {
      totalSuccessful += s.successfulDistricts || 0;
      totalFailed += s.failedDistricts || 0;
    });
  }

  // Helper to chunk states into rows of 3
  function chunkArray(arr: any[], size: number) {
    const res = [];
    for (let i = 0; i < arr.length; i += size) {
      res.push(arr.slice(i, i + size));
    }
    return res;
  }
  const stateRows = chunkArray(states, 3);

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Rainfall Dashboard - All States</h1>
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card><CardContent><div className="text-xs text-gray-500">Total States</div><div className="text-2xl font-bold">{totalStates}</div></CardContent></Card>
          <Card><CardContent><div className="text-xs text-gray-500">Total Successful Districts</div><div className="text-2xl font-bold text-green-600">{totalSuccessful}</div></CardContent></Card>
          <Card><CardContent><div className="text-xs text-gray-500">Total Failed Districts</div><div className="text-2xl font-bold text-red-600">{totalFailed}</div></CardContent></Card>
          <Card><CardContent><div className="text-xs text-gray-500">Total Records</div><div className="text-2xl font-bold">{totalRecords}</div></CardContent></Card>
        </div>
        {/* Filter Controls */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <CardTitle className="text-lg">Filter States</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant={viewMode === "grid" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                >
                  <Grid3X3 className="h-4 w-4 mr-2" />
                  Grid
                </Button>
                <Button
                  variant={viewMode === "table" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("table")}
                >
                  <Table className="h-4 w-4 mr-2" />
                  Table
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search states..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="md:w-48">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    <SelectItem value="success">Success Only</SelectItem>
                    <SelectItem value="failed">Failed Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              Showing {states.length} of {rainfallData.totalStatesProcessed || states.length} states
            </div>
          </CardContent>
        </Card>
        {/* States Grid */}
        {viewMode === 'grid' && (
          <div className="space-y-8">
            {stateRows.map((row, rowIdx) => (
              <div key={rowIdx} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {row.map((stateName: string) => {
                  const stateRain = rainfallData.stateData.find((s: any) => s.state === stateName);
                  return (
                    <Card key={stateName} className="mb-6">
                      <CardHeader className="pb-2 cursor-pointer" onClick={() => setExpandedState(expandedState === stateName ? null : stateName)}>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{stateName}</CardTitle>
                          <span className="text-xs text-gray-500">{expandedState === stateName ? 'Hide' : 'Show'} Districts</span>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="mb-2">
                          <div>Status: <span className="font-semibold">{stateRain ? 'Success' : 'No Data'}</span></div>
                          <div>Districts: <span className="font-semibold">{stateRain ? stateRain.totalDistricts : districtsByState[stateName]?.length || 0}</span></div>
                          <div>Records: <span className="font-semibold">{stateRain ? stateRain.totalRecords : 0}</span></div>
                          {stateRain && (
                            <div className="text-xs text-gray-500">{stateRain.successfulDistricts} districts with data, {stateRain.failedDistricts} failed</div>
                          )}
                        </div>
                        {expandedState === stateName && (
                          <div className="mt-2">
                            <div className="font-semibold mb-2 text-sm">Districts:</div>
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                              {districtsByState[stateName]?.map((district: string) => {
                                const rain = getDistrictRainfall(stateName, district);
                                return (
                                  <div key={district} className="border rounded p-2 bg-gray-50 mb-2">
                                    <div className="flex justify-between items-center">
                                      <span className="font-medium text-sm">{district}</span>
                                      <span className="text-xs">{rain ? (rain.statusCode === 200 ? 'Success' : 'No Data') : 'No Data'}</span>
                                    </div>
                                    <div className="text-xs text-gray-600">Records: {rain ? rain.recordCount : 0}</div>
                                    <div className="text-xs text-gray-400">{rain ? rain.message : 'No rainfall data available'}</div>
                                    {rain && rain.data && rain.data.length > 0 && (
                                      <details className="mt-2">
                                        <summary className="cursor-pointer text-xs text-blue-600">Show rainfall records</summary>
                                        <div className="overflow-x-auto mt-2">
                                          <table className="min-w-full text-xs border">
                                            <thead>
                                              <tr className="bg-gray-100">
                                                <th className="p-1 border">Station</th>
                                                <th className="p-1 border">Rainfall (mm)</th>
                                                <th className="p-1 border">Date</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {rain.data.map((rec: any, idx: number) => (
                                                <tr key={idx}>
                                                  <td className="p-1 border">{rec.stationName}</td>
                                                  <td className="p-1 border">{rec.dataValue}</td>
                                                  <td className="p-1 border">{rec.dataTime ? new Date(rec.dataTime).toLocaleString() : ''}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      </details>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {/* Table View */}
        {viewMode === 'table' && (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">State</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Districts</th>
                    <th className="text-left p-4 font-medium">Records</th>
                    <th className="text-left p-4 font-medium">Expand</th>
                  </tr>
                </thead>
                <tbody>
                  {states.map((stateName) => {
                    const stateRain = rainfallData.stateData.find((s: any) => s.state === stateName);
                    const isExpanded = expandedState === stateName;
                    return (
                      <>
                        <tr key={stateName} className="border-b hover:bg-gray-50">
                          <td className="p-4 font-medium">{stateName}</td>
                          <td className="p-4">{stateRain ? 'Success' : 'No Data'}</td>
                          <td className="p-4">{stateRain ? stateRain.totalDistricts : districtsByState[stateName]?.length || 0}</td>
                          <td className="p-4">{stateRain ? stateRain.totalRecords : 0}</td>
                          <td className="p-4">
                            <Button size="sm" variant="outline" onClick={() => setExpandedState(isExpanded ? null : stateName)}>
                              {isExpanded ? 'Hide' : 'Show'}
                            </Button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={5} className="bg-gray-50 p-4">
                              <div className="font-semibold mb-2 text-sm">Districts:</div>
                              <div className="space-y-2 max-h-96 overflow-y-auto">
                                {districtsByState[stateName]?.map((district: string) => {
                                  const rain = getDistrictRainfall(stateName, district);
                                  return (
                                    <div key={district} className="border rounded p-2 bg-white mb-2">
                                      <div className="flex justify-between items-center">
                                        <span className="font-medium text-sm">{district}</span>
                                        <span className="text-xs">{rain ? (rain.statusCode === 200 ? 'Success' : 'No Data') : 'No Data'}</span>
                                      </div>
                                      <div className="text-xs text-gray-600">Records: {rain ? rain.recordCount : 0}</div>
                                      <div className="text-xs text-gray-400">{rain ? rain.message : 'No rainfall data available'}</div>
                                      {rain && rain.data && rain.data.length > 0 && (
                                        <details className="mt-2">
                                          <summary className="cursor-pointer text-xs text-blue-600">Show rainfall records</summary>
                                          <div className="overflow-x-auto mt-2">
                                            <table className="min-w-full text-xs border">
                                              <thead>
                                                <tr className="bg-gray-100">
                                                  <th className="p-1 border">Station</th>
                                                  <th className="p-1 border">Rainfall (mm)</th>
                                                  <th className="p-1 border">Date</th>
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {rain.data.map((rec: any, idx: number) => (
                                                  <tr key={idx}>
                                                    <td className="p-1 border">{rec.stationName}</td>
                                                    <td className="p-1 border">{rec.dataValue}</td>
                                                    <td className="p-1 border">{rec.dataTime ? new Date(rec.dataTime).toLocaleString() : ''}</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        </details>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );

            {/* Table View */}
}

export default RainfallDashboard;
