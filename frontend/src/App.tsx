import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { NotificationProvider } from "./context/NotificationContext";
import { SavedEventsProvider } from "./context/SavedEventsContext";
import { AppLocationProvider } from "./context/LocationContext";
import { ToastProvider } from "./components/common/Toast";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";
import AppLayout from "./layouts/AppLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";
import ExploreEvents from "./pages/ExploreEvents";
import CreateEvent from "./pages/CreateEvent";
import EditEvent from "./pages/EditEvent";
import MyEvents from "./pages/MyEvents";
import EventDetails from "./pages/EventDetails";
import EventJoinRequests from "./pages/EventJoinRequests";
import MyRequests from "./pages/MyRequests";
import People from "./pages/People";
import Connections from "./pages/Connections";
import UserProfile from "./pages/UserProfile";
import Messages from "./pages/Messages";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import SavedEvents from "./pages/SavedEvents";
import NetworkProgressBar from "./components/common/NetworkProgressBar";

function App() {
  return (
    <BrowserRouter>
      <NetworkProgressBar />
      <AuthProvider>
        <ToastProvider>
        <AppLocationProvider>
        <SavedEventsProvider>
          <SocketProvider>
            <NotificationProvider>
              <Routes>
                <Route path="/" element={<Home />} />

                <Route path="/verify-email" element={<VerifyEmail />} />

                <Route element={<PublicRoute />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/explore" element={<ExploreEvents />} />
                    <Route path="/saved" element={<SavedEvents />} />
                    <Route path="/events/create" element={<CreateEvent />} />
                    <Route path="/events/:id" element={<EventDetails />} />
                    <Route path="/events/:id/edit" element={<EditEvent />} />
                    <Route
                      path="/events/:id/requests"
                      element={<EventJoinRequests />}
                    />
                    <Route path="/my-events" element={<MyEvents />} />
                    <Route path="/my-requests" element={<MyRequests />} />
                    <Route path="/people" element={<People />} />
                    <Route path="/connections" element={<Connections />} />
                    <Route path="/users/:id" element={<UserProfile />} />
                    <Route path="/messages" element={<Messages />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/settings" element={<Settings />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </NotificationProvider>
          </SocketProvider>
        </SavedEventsProvider>
        </AppLocationProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
