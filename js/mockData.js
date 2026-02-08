/**
 * Civic-Resolve - Mock Data Module
 * Contains sample data for development and testing
 */

(function() {
  'use strict';

  // Issue Categories
  const CATEGORIES = {
    roads: { label: 'Roads & Potholes', icon: 'road' },
    sanitation: { label: 'Sanitation & Waste', icon: 'trash' },
    water: { label: 'Water & Drainage', icon: 'droplet' },
    electricity: { label: 'Electricity', icon: 'zap' },
    safety: { label: 'Public Safety', icon: 'shield' },
    parks: { label: 'Parks & Recreation', icon: 'tree' },
    signage: { label: 'Signs & Signals', icon: 'signpost' },
    other: { label: 'Other', icon: 'more' }
  };

  // Issue Statuses - Consistent lifecycle colors
  const STATUSES = {
    submitted: { label: 'Submitted', color: '#1e40af', bgColor: '#dbeafe' },
    acknowledged: { label: 'Acknowledged', color: '#4338ca', bgColor: '#e0e7ff' },
    'in-progress': { label: 'In Progress', color: '#92400e', bgColor: '#fef3c7' },
    progress: { label: 'In Progress', color: '#92400e', bgColor: '#fef3c7' },
    open: { label: 'Submitted', color: '#1e40af', bgColor: '#dbeafe' },
    resolved: { label: 'Resolved', color: '#065f46', bgColor: '#d1fae5' },
    rejected: { label: 'Rejected', color: '#991b1b', bgColor: '#fee2e2' }
  };

  // Priority Levels
  const PRIORITIES = {
    low: { label: 'Low', color: '#10b981' },
    medium: { label: 'Medium', color: '#f59e0b' },
    high: { label: 'High', color: '#f97316' },
    critical: { label: 'Critical', color: '#ef4444' }
  };

  // Areas/Districts
  const AREAS = {
    downtown: 'Downtown District',
    north: 'North Zone',
    south: 'South Zone',
    east: 'East District',
    west: 'West District',
    central: 'Central Area'
  };

  // Mock Issues Data with coordinates
  const mockIssues = [
    {
      id: 'CR-2024-48291',
      title: 'Large pothole on Main Street',
      description: 'Deep pothole causing traffic slowdown and potential vehicle damage. Located near the bus stop, approximately 2 feet wide and 6 inches deep.',
      category: 'roads',
      status: 'open',
      priority: 'high',
      area: 'downtown',
      location: {
        address: '123 Main Street, Downtown',
        lat: 28.6139,
        lng: 77.2090
      },
      reportedBy: 'Anonymous',
      reportedDate: '2024-01-15',
      subscribers: 24,
      timeline: [
        { date: '2024-01-15', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-16', status: 'Under Review', note: 'Assigned to Roads Department' }
      ]
    },
    {
      id: 'CR-2024-48290',
      title: 'Street light not working',
      description: 'The street light near the park entrance has been out for over a week. Creates safety concerns for evening pedestrians.',
      category: 'electricity',
      status: 'progress',
      priority: 'medium',
      area: 'north',
      location: {
        address: '45 Park Avenue, North Zone',
        lat: 28.6180,
        lng: 77.2150
      },
      reportedBy: 'john.doe@email.com',
      reportedDate: '2024-01-14',
      subscribers: 18,
      timeline: [
        { date: '2024-01-14', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-15', status: 'Under Review', note: 'Assigned to Electrical Dept' },
        { date: '2024-01-17', status: 'In Progress', note: 'Technician dispatched' }
      ]
    },
    {
      id: 'CR-2024-48289',
      title: 'Overflowing garbage bin',
      description: 'Community garbage bin has been overflowing for 3 days. Causing bad smell and attracting pests.',
      category: 'sanitation',
      status: 'resolved',
      priority: 'medium',
      area: 'east',
      location: {
        address: '78 Market Road, East District',
        lat: 28.6100,
        lng: 77.2200
      },
      reportedBy: 'resident123',
      reportedDate: '2024-01-10',
      subscribers: 12,
      timeline: [
        { date: '2024-01-10', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-10', status: 'Under Review', note: 'Assigned to Sanitation' },
        { date: '2024-01-11', status: 'In Progress', note: 'Collection scheduled' },
        { date: '2024-01-12', status: 'Resolved', note: 'Bin emptied and area cleaned' }
      ]
    },
    {
      id: 'CR-2024-48288',
      title: 'Water pipe leakage',
      description: 'Underground water pipe leaking causing water wastage and wet roads. Risk of accidents.',
      category: 'water',
      status: 'open',
      priority: 'critical',
      area: 'south',
      location: {
        address: '92 Lake View Road, South Zone',
        lat: 28.6050,
        lng: 77.2030
      },
      reportedBy: 'Anonymous',
      reportedDate: '2024-01-18',
      subscribers: 35,
      timeline: [
        { date: '2024-01-18', status: 'Submitted', note: 'Issue reported by citizen' }
      ]
    },
    {
      id: 'CR-2024-48287',
      title: 'Damaged park bench',
      description: 'Wooden bench in central park is broken and has sharp edges. Unsafe for public use.',
      category: 'parks',
      status: 'progress',
      priority: 'low',
      area: 'central',
      location: {
        address: 'Central Park, Main Lawn',
        lat: 28.6120,
        lng: 77.2100
      },
      reportedBy: 'parkfan@email.com',
      reportedDate: '2024-01-12',
      subscribers: 8,
      timeline: [
        { date: '2024-01-12', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-14', status: 'Under Review', note: 'Assigned to Parks Dept' },
        { date: '2024-01-16', status: 'In Progress', note: 'Replacement ordered' }
      ]
    },
    {
      id: 'CR-2024-48286',
      title: 'Missing stop sign at intersection',
      description: 'Stop sign at the T-junction has been missing for several days. Near-miss accidents reported.',
      category: 'signage',
      status: 'open',
      priority: 'high',
      area: 'west',
      location: {
        address: 'Corner of 5th Ave and Oak Street',
        lat: 28.6160,
        lng: 77.2000
      },
      reportedBy: 'concerned_driver',
      reportedDate: '2024-01-17',
      subscribers: 42,
      timeline: [
        { date: '2024-01-17', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-18', status: 'Under Review', note: 'Marked as priority' }
      ]
    },
    {
      id: 'CR-2024-48285',
      title: 'Blocked drainage causing flooding',
      description: 'Storm drain is completely blocked with debris. Street floods during light rain.',
      category: 'water',
      status: 'progress',
      priority: 'high',
      area: 'downtown',
      location: {
        address: '200 Commerce Street, Downtown',
        lat: 28.6145,
        lng: 77.2070
      },
      reportedBy: 'shop_owner@business.com',
      reportedDate: '2024-01-13',
      subscribers: 28,
      timeline: [
        { date: '2024-01-13', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-14', status: 'Under Review', note: 'Assigned to Drainage' },
        { date: '2024-01-15', status: 'In Progress', note: 'Crew dispatched for cleaning' }
      ]
    },
    {
      id: 'CR-2024-48284',
      title: 'Abandoned vehicle blocking road',
      description: 'Car has been abandoned for over 2 weeks, partially blocking traffic lane.',
      category: 'safety',
      status: 'resolved',
      priority: 'medium',
      area: 'north',
      location: {
        address: '67 Industrial Avenue, North Zone',
        lat: 28.6200,
        lng: 77.2120
      },
      reportedBy: 'Anonymous',
      reportedDate: '2024-01-05',
      subscribers: 15,
      timeline: [
        { date: '2024-01-05', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-06', status: 'Under Review', note: 'Assigned to Traffic Police' },
        { date: '2024-01-08', status: 'In Progress', note: 'Owner contacted' },
        { date: '2024-01-10', status: 'Resolved', note: 'Vehicle towed' }
      ]
    },
    {
      id: 'CR-2024-48283',
      title: 'Cracked sidewalk hazard',
      description: 'Large crack in sidewalk near school. Multiple people have tripped.',
      category: 'roads',
      status: 'open',
      priority: 'high',
      area: 'east',
      location: {
        address: 'Near Public School #5, East District',
        lat: 28.6080,
        lng: 77.2180
      },
      reportedBy: 'parent_concerned',
      reportedDate: '2024-01-16',
      subscribers: 55,
      timeline: [
        { date: '2024-01-16', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-17', status: 'Under Review', note: 'Marked as priority due to school proximity' }
      ]
    },
    {
      id: 'CR-2024-48282',
      title: 'Illegal dumping site',
      description: 'Construction debris being illegally dumped in vacant lot. Growing pile.',
      category: 'sanitation',
      status: 'progress',
      priority: 'medium',
      area: 'south',
      location: {
        address: 'Vacant lot on River Road',
        lat: 28.6020,
        lng: 77.2050
      },
      reportedBy: 'eco_watch@email.com',
      reportedDate: '2024-01-11',
      subscribers: 20,
      timeline: [
        { date: '2024-01-11', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-12', status: 'Under Review', note: 'Investigation started' },
        { date: '2024-01-15', status: 'In Progress', note: 'Clean-up scheduled, violator identified' }
      ]
    },
    {
      id: 'CR-2024-48281',
      title: 'Faulty traffic signal',
      description: 'Traffic light showing green in all directions. Extremely dangerous.',
      category: 'signage',
      status: 'resolved',
      priority: 'critical',
      area: 'central',
      location: {
        address: 'Main intersection, Central Area',
        lat: 28.6130,
        lng: 77.2110
      },
      reportedBy: 'traffic_watcher',
      reportedDate: '2024-01-08',
      subscribers: 89,
      timeline: [
        { date: '2024-01-08', status: 'Submitted', note: 'Issue reported by citizen' },
        { date: '2024-01-08', status: 'Emergency Response', note: 'Traffic police deployed' },
        { date: '2024-01-09', status: 'In Progress', note: 'Technical team working on site' },
        { date: '2024-01-09', status: 'Resolved', note: 'Signal controller replaced' }
      ]
    },
    {
      id: 'CR-2024-48280',
      title: 'Fallen tree branch blocking path',
      description: 'Large branch from old tree has fallen on jogging path. Blocking access.',
      category: 'parks',
      status: 'open',
      priority: 'low',
      area: 'west',
      location: {
        address: 'Riverside Trail, West District',
        lat: 28.6140,
        lng: 77.1980
      },
      reportedBy: 'morning_jogger',
      reportedDate: '2024-01-18',
      subscribers: 6,
      timeline: [
        { date: '2024-01-18', status: 'Submitted', note: 'Issue reported by citizen' }
      ]
    }
  ];

  // Mock Statistics
  const mockStatistics = {
    total: mockIssues.length,
    open: mockIssues.filter(i => i.status === 'open').length,
    progress: mockIssues.filter(i => i.status === 'progress').length,
    resolved: mockIssues.filter(i => i.status === 'resolved').length
  };

  // Export to global scope for other modules
  window.CivicResolve = window.CivicResolve || {};
  window.CivicResolve.mockData = {
    categories: CATEGORIES,
    statuses: STATUSES,
    priorities: PRIORITIES,
    areas: AREAS,
    issues: mockIssues,
    statistics: mockStatistics,
    
    // Helper methods
    getIssueById: function(id) {
      return mockIssues.find(issue => issue.id === id);
    },
    
    filterIssues: function(filters) {
      return mockIssues.filter(issue => {
        if (filters.category && filters.category !== 'all' && issue.category !== filters.category) return false;
        if (filters.status && filters.status !== 'all' && issue.status !== filters.status) return false;
        if (filters.area && filters.area !== 'all' && issue.area !== filters.area) return false;
        return true;
      });
    }
  };

})();
