
import React, { Suspense, lazy } from 'react';
import { UsersIcon, BriefcaseIcon, ClipboardListIcon, ReceiptTaxIcon, ArrowUpIcon, ArrowDownIcon } from '../components/icons/Icons';
import ErrorBoundary from '../components/common/ErrorBoundary';

const SalesChart = lazy(() => import('../components/dashboard/SalesChart'));

interface DashboardPageProps {
  title: string;
}

const stats = [
  { name: 'New Leads', value: '1,204', change: '+12.5%', changeType: 'increase', icon: UsersIcon },
  { name: 'Active Projects', value: '82', change: '+2.1%', changeType: 'increase', icon: BriefcaseIcon },
  { name: 'Tasks Due', value: '15', change: '-5.8%', changeType: 'decrease', icon: ClipboardListIcon },
  { name: 'Revenue (Month)', value: '$25,650', change: '+8.3%', changeType: 'increase', icon: ReceiptTaxIcon },
];

const DashboardPage: React.FC<DashboardPageProps> = ({ title }) => {
  return (
    <div>
      <h1 className="text-3xl font-bold text-text-primary mb-6">{title}</h1>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <StatCard key={stat.name} {...stat} />
        ))}
      </div>

      {/* Sales Chart Section */}
      <div className="bg-card-bg p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4">Sales & Leads Overview</h2>
        <ErrorBoundary fallback={<div className="h-[300px] w-full flex items-center justify-center text-red-500 font-semibold">Chart failed to load.</div>}>
          <Suspense fallback={<div className="h-[300px] w-full flex items-center justify-center text-text-secondary">Loading Chart...</div>}>
            <SalesChart />
          </Suspense>
        </ErrorBoundary>
      </div>


      {/* Recent Activity */}
      <div className="bg-card-bg p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
          <ul className="space-y-4">
              <ActivityItem user="John Doe" action="added a new lead" details="Acme Inc." time="2m ago" />
              <ActivityItem user="Jane Smith" action="completed a task" details="Project Phoenix" time="15m ago" />
              <ActivityItem user="Mike Johnson" action="closed a deal" details="$5,000 with Globex Corp" time="1h ago" />
              <ActivityItem user="Sarah Brown" action="sent an invoice" details="Invoice #INV-007" time="3h ago" />
          </ul>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ name: string; value: string; change: string; changeType: string; icon: React.FC<{className: string}> }> = ({ name, value, change, changeType, icon: Icon }) => {
    const isIncrease = changeType === 'increase';
    return (
        <div className="bg-card-bg p-6 rounded-lg shadow-md flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-text-secondary">{name}</p>
                <p className="text-3xl font-bold text-text-primary">{value}</p>
                <div className={`flex items-center text-sm mt-1 ${isIncrease ? 'text-green-600' : 'text-red-600'}`}>
                    {isIncrease ? <ArrowUpIcon className="h-4 w-4"/> : <ArrowDownIcon className="h-4 w-4"/>}
                    <span className="ml-1">{change}</span>
                </div>
            </div>
            <div className="bg-primary/10 p-3 rounded-full">
                <Icon className="h-6 w-6 text-primary" />
            </div>
        </div>
    );
};

const ActivityItem: React.FC<{user: string, action: string, details: string, time: string}> = ({user, action, details, time}) => (
    <li className="flex items-start">
        <div className="bg-gray-200 rounded-full h-8 w-8 flex-shrink-0"></div>
        <div className="ml-3">
            <p className="text-sm text-gray-800">
                <span className="font-semibold">{user}</span> {action} <span className="font-semibold">{details}</span>.
            </p>
            <p className="text-xs text-gray-500">{time}</p>
        </div>
    </li>
);

export default DashboardPage;
