export const metadata = {
  id: 'jee-mains-mock_v1',
  name: 'JEE Mains — Mock (v1)',
  version: '1.0.0',
  apiVersion: '1.0.0',
  allowedRoles: ['student', 'staff', 'admin'],
  route: 'jee-mains-mock',
  icon: '📝',
};

export const loader = () => import('./MockTest');

export const subPlugins = [
  {
    metadata: {
      id: 'student_analytics',
      name: 'Student Analytics',
      version: '1.0.0',
      apiVersion: '1.0.0',
      allowedRoles: ['student', 'staff', 'admin'],
      route: 'student-analytics',
      icon: '📊',
    },
    loader: () => import('./student_analytics/AnalyticsDashboard'),
  },
];
