
import { useState } from "react";
import {
  Container,
  Card,
  Form,
  Button,
  Alert,
} from "react-bootstrap";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  ref,
  set,
} from "firebase/database";

import { auth, database } from "./firebase";
import ComposeMail from "./ComposeMail";
import Mailbox from "./Mailbox";

import "./App.css";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [isLogin, setIsLogin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const [showCompose, setShowCompose] = useState(false);

  // Signup Handler
  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password || !confirmPassword) {
      setError("All fields are mandatory.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const result = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      await set(ref(database, `users/${result.user.uid}`), {
        email: result.user.email,
      });

      console.log("User has successfully signed up.");

      setEmail("");
      setPassword("");
      setConfirmPassword("");

    } catch (error) {
      console.error(error);

      if (error.code === "auth/email-already-in-use") {
        setError("This email is already registered.");
      } else if (error.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else if (error.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else {
        setError("Something went wrong. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  };

  // Login Handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Email and password are required.");
      return;
    }

    try {
      setLoading(true);

      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const token = await result.user.getIdToken();

      localStorage.setItem("token", token);

      await set(ref(database, `users/${result.user.uid}`), {
        email: result.user.email,
      });

      console.log("User successfully logged in.");

      setCurrentUser(result.user);
      setIsLoggedIn(true);

    } catch (error) {
      console.error(error);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        setError("Invalid email or password.");
      } else if (error.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else {
        setError("Something went wrong. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  };

  // Logout Handler
  const handleLogout = async () => {
    try {
      await signOut(auth);

      localStorage.removeItem("token");

      setCurrentUser(null);
      setIsLoggedIn(false);
      setShowCompose(false);

      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setIsLogin(true);
      setError("");

    } catch (error) {
      console.error("Logout error:", error);
      setError("Unable to logout. Please try again.");
    }
  };

  // Compose Mail Screen
  if (isLoggedIn && currentUser && showCompose) {
    return (
      <ComposeMail
        currentUser={currentUser}
        onBack={() => setShowCompose(false)}
      />
    );
  }

  // Mailbox Screen
  if (isLoggedIn && currentUser) {
    return (
      <Mailbox
        currentUser={currentUser}
        onCompose={() => setShowCompose(true)}
        onLogout={handleLogout}
      />
    );
  }

  // Signup / Login Screen
  return (
    <Container className="signup-container">
      <Card className="signup-card shadow">
        <Card.Body>

          <h2 className="text-center mb-2">
            Mail Box Client
          </h2>

          <p className="text-center text-muted mb-4">
            {isLogin
              ? "Login to your account"
              : "Create your account"}
          </p>

          {error && (
            <Alert variant="danger">
              {error}
            </Alert>
          )}

          <Form onSubmit={isLogin ? handleLogin : handleSignup}>

            <Form.Group className="mb-3">
              <Form.Label>Email</Form.Label>

              <Form.Control
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Password</Form.Label>

              <Form.Control
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Form.Group>

            {!isLogin && (
              <Form.Group className="mb-3">
                <Form.Label>Confirm Password</Form.Label>

                <Form.Control
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  required
                />
              </Form.Group>
            )}

            <Button
              variant="primary"
              type="submit"
              className="w-100"
              disabled={
                !email ||
                !password ||
                (!isLogin && !confirmPassword) ||
                loading
              }
            >
              {loading
                ? isLogin
                  ? "Logging In..."
                  : "Signing Up..."
                : isLogin
                  ? "Login"
                  : "Sign Up"}
            </Button>

            <div className="text-center mt-3">
              <button
                type="button"
                className="toggle-link"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError("");
                  setEmail("");
                  setPassword("");
                  setConfirmPassword("");
                }}
              >
                {isLogin
                  ? "Don't have an account? Sign Up"
                  : "Already have an account? Login"}
              </button>
            </div>

          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
}

export default App;
