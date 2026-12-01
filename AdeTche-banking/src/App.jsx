import React from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import About from './components/About';
import WhyChooseAdeTech from './components/WhyChooseAdeTech';
import Services from './components/Services';
import Map from './components/Map';
import CSR from './components/CSR';
import Customers from './components/Customers';
import Contact from './components/Contact';
import Footer from './components/Footer';
import MobileAppDock from './components/MobileAppDock';

import Register from './pages/auth/Register';
import VerifyEmail from './pages/auth/VerifyEmail';
import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import WelcomeDashboard from './welcome/WelcomeDashboard';
import {
  DashboardLayout,
  Overview,
  SendMoney,
  AddMoney,
  WithdrawMoney,
  PayBills,
  AirtimeData,
  TransactionHistory,
  AccountStatement,
  Beneficiaries,
  RequestMoney,
  MySavings,
  SavingsGoals,
  Investment,
  Loans,
  VirtualCards,
  ManageCards,
  ScheduledPayments,
  SpendingAnalytics,
  AccountSecurity,
  TransactionPin,
  ManageDevices,
  CustomerSupport,
  ReferralProgram,
  DownloadReceipt,
  Profile as CustomerProfile,
  Notifications as CustomerNotifications,
  Logout
} from './pages/dashboard';

import ProtectedRoute from './components/ProtectedRoute';
import { AdminDashboard } from './pages/admin';

function HomePage() {
  return (
    <div className="min-h-screen bg-[#071527] text-white flex flex-col selection:bg-blue-600 selection:text-white">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <HeroSection />
        <About />
        <WhyChooseAdeTech />
        <Services />
        <Map />
        <CSR />
        <Customers />
        <Contact />
      </main>
      <Footer />

      <MobileAppDock />
    </div>
  );
}

function App() {
  return (
    <Routes>

      <Route path="/" element={<HomePage />} />

      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/welcome" element={<WelcomeDashboard />} />
      <Route path="/onboarding" element={<WelcomeDashboard />} />
      <Route path="/dashboard" element={<Outlet />}>
        <Route index element={<WelcomeDashboard />} />
        <Route element={<ProtectedRoute redirectPath="/login" />}>
          <Route element={<DashboardLayout />}>
            <Route path="overview" element={<Overview />} />
            <Route path="transfer" element={<SendMoney />} />
            <Route path="add-money" element={<AddMoney />} />
            <Route path="withdraw" element={<WithdrawMoney />} />
            <Route path="bills" element={<PayBills />} />
            <Route path="airtime-data" element={<AirtimeData />} />
            <Route path="transactions" element={<TransactionHistory />} />
            <Route path="account-statement" element={<AccountStatement />} />
            <Route path="beneficiaries" element={<Beneficiaries />} />
            <Route path="request-money" element={<RequestMoney />} />
            <Route path="savings" element={<MySavings />} />
            <Route path="savings-goals" element={<SavingsGoals />} />
            <Route path="investment" element={<Investment />} />
            <Route path="loans" element={<Loans />} />
            <Route path="cards" element={<VirtualCards />} />
            <Route path="manage-cards" element={<ManageCards />} />
            <Route path="scheduled-payments" element={<ScheduledPayments />} />
            <Route path="analytics" element={<SpendingAnalytics />} />
            <Route path="profile" element={<CustomerProfile />} />
            <Route path="notifications" element={<CustomerNotifications />} />
            <Route path="security" element={<AccountSecurity />} />
            <Route path="transaction-pin" element={<TransactionPin />} />
            <Route path="devices" element={<ManageDevices />} />
            <Route path="support" element={<CustomerSupport />} />
            <Route path="referrals" element={<ReferralProgram />} />
            <Route path="download-receipt" element={<DownloadReceipt />} />
            <Route path="logout" element={<Logout />} />
          </Route>
        </Route>
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute redirectPath="/login">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
