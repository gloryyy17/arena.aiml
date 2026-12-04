import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import EventDetails from './pages/EventDetails';
import DashboardRouter from './pages/DashboardRouter';
import CreateEvent from './pages/faculty/CreateEvent';
import MyRegistrations from './pages/student/MyRegistrations';
import StudentCertificates from './pages/student/StudentCertificates';
import StudentProfile from './pages/student/StudentProfile';
import EventRegistrations from './pages/faculty/EventRegistrations';
import ProtectedRoute from './components/ProtectedRoute';
import ChatWidget from './components/ChatWidget';
import { useAuth } from './context/AuthContext';

// AI Hub Pages
import AIHub from './pages/ai-hub/AIHub';
import PosterGenerator from './pages/ai-hub/PosterGenerator';
import CertificateGenerator from './pages/ai-hub/CertificateGenerator';
import EventDescriptionGenerator from './pages/ai-hub/EventDescriptionGenerator';
import EmailStudio from './pages/ai-hub/EmailStudio';
import ChatbotPage from './pages/ai-hub/ChatbotPage';
import FeedbackAnalysis from './pages/ai-hub/FeedbackAnalysis';
import RecommendationsView from './pages/ai-hub/RecommendationsView';
import PromptSystemView from './pages/ai-hub/PromptSystemView';

const CertificatesRouteView = () => {
  const { user } = useAuth();
  return user?.role === 'student' ? <StudentCertificates /> : <CertificateGenerator />;
};

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/events" element={<Landing />} />
        <Route path="/about" element={<Landing />} />
        <Route path="/contact" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/events/:id" element={<EventDetails />} />

        {/* Dashboard Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardRouter />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/create"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <CreateEvent />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/registrations"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <MyRegistrations />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/certificates"
          element={
            <ProtectedRoute allowedRoles={['student', 'faculty', 'admin']}>
              <CertificatesRouteView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/profile"
          element={
            <ProtectedRoute allowedRoles={['student', 'faculty', 'admin']}>
              <StudentProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/events/:eventId/registrations"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <EventRegistrations />
            </ProtectedRoute>
          }
        />

        {/* AI Hub Routes */}
        <Route
          path="/ai-hub"
          element={
            <ProtectedRoute>
              <AIHub />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/certificate"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <CertificateGenerator />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/poster"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <PosterGenerator />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/description"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <EventDescriptionGenerator />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/email"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <EmailStudio />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/chat"
          element={
            <ProtectedRoute>
              <ChatbotPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/feedback"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <FeedbackAnalysis />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/recommendations"
          element={
            <ProtectedRoute allowedRoles={['student', 'faculty']}>
              <RecommendationsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-hub/prompts"
          element={
            <ProtectedRoute allowedRoles={['faculty', 'admin']}>
              <PromptSystemView />
            </ProtectedRoute>
          }
        />
      </Routes>

      {/* Global Floating AI Concierge Chatbot Widget */}
      <ChatWidget />
    </>
  );
}

export default App;