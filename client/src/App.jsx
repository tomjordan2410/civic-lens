import "./App.css";
import Auth from "./components/Auth/Auth.jsx";
import All from "./components/All/All.jsx";
import { useState, useEffect } from "react";
import Create from "./components/Create/Create.jsx";
import Nav from "./components/Nav/Nav.jsx";
import Edit from "./components/Edit/Edit.jsx";
import Detail from "./components/Detail/Detail.jsx";
import { Routes, Route, useNavigate, Navigate } from "react-router-dom";

function App() {
  let [token, setToken] = useState(() => localStorage.getItem("token"));
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const handleIssueCreated = () => {
    navigate("/issues");
  };

  const handleEdit = (issue) => {
    navigate(`/issues/${issue.id}/edit`);
  };

  const handleIssueUpdated = () => {
    navigate("/issues");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setCurrentUser(null);
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const handleSessionExpired = (event) => {
        if (!token || event.detail.token !== token) return;

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setCurrentUser(null);

        navigate("/login", { replace: true });
    };

    window.addEventListener("session-expired", handleSessionExpired);

    return () => {
        window.removeEventListener("session-expired", handleSessionExpired);
    };
}, [token, navigate]);

  return token ? (
    <>
      <Nav
        onLogout={handleLogout}
        onCreate={() => navigate("/issues/new")}
        onFeed={() => navigate("/issues")}
      />
      <Routes>
        <Route
          path="/issues"
          element={<All token={token} />}
        />

        <Route
          path="/issues/new"
          element={<Create token={token} onCreated={handleIssueCreated} />}
        />

        <Route
          path="/issues/:issueId"
          element={
            <Detail
              token={token}
              currentUser={currentUser}
              onEdit={handleEdit}
              onDeleted={() => navigate("/issues", { replace: true })}
            />
          }
        />

        <Route
          path="/issues/:issueId/edit"
          element={
            <Edit
              token={token}
              onUpdated={handleIssueUpdated}
            />
          }
        />

        <Route path="/" element={<Navigate to="/issues" replace />} />
        <Route path="/login" element={<Navigate to="/issues" replace />} />
        <Route path="/register" element={<Navigate to="/issues" replace />} />
        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </>
  ) : (
    <Routes>
    <Route
    path="/login"
    element={
      <Auth 
      key="login"
      mode="login"
      setToken={setToken} 
      setCurrentUser={setCurrentUser} />
    }
    />
    <Route
    path="/register"
    element={
      <Auth 
      key="register"
      mode="register"
      setToken={setToken}
      setCurrentUser={setCurrentUser}
      />
    }
    />
    <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
