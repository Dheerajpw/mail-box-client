
import { useState } from "react";
import {
  Container,
  Card,
  Form,
  Button,
  Alert,
} from "react-bootstrap";

import {
  get,
  ref,
  push,
  set,
} from "firebase/database";

import { database } from "./firebase";
import TextEditor from "./TextEditor";

import "./ComposeMail.css";

function ComposeMail({ currentUser, onBack }) {
  const [receiverEmail, setReceiverEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [editorKey, setEditorKey] = useState(0);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendMail = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!receiverEmail.trim() || !subject.trim() || !body.trim()) {
      setError("Please fill all fields.");
      return;
    }

    if (
      receiverEmail.trim().toLowerCase() ===
      currentUser.email.toLowerCase()
    ) {
      setError("You cannot send mail to yourself.");
      return;
    }

    try {
      setLoading(true);

      // Get registered users from Firebase
      const usersSnapshot = await get(ref(database, "users"));

      if (!usersSnapshot.exists()) {
        setError("No registered users found.");
        return;
      }

      const users = usersSnapshot.val();

      // Find receiver using email address
      const receiverEntry = Object.entries(users).find(
        ([uid, user]) =>
          user.email?.toLowerCase() ===
          receiverEmail.trim().toLowerCase()
      );

      if (!receiverEntry) {
        setError("Receiver is not registered in this application.");
        return;
      }

      const [receiverUid, receiver] = receiverEntry;

      // Generate unique mail ID
      const mailRef = push(ref(database, "mailboxes"));

      // Create mail object
      const mail = {
        senderUid: currentUser.uid,
        senderEmail: currentUser.email,
        receiverUid,
        receiverEmail: receiver.email,
        subject: subject.trim(),
        body,
        sentAt: Date.now(),

        // Gmail-like email properties
        isRead: false,
        isStarred: false,
        isArchived: false,
        isSpam: false,
        isDeleted: false,
      };

      // Save mail in receiver Inbox
      await set(
        ref(
          database,
          `mailboxes/${receiverUid}/inbox/${mailRef.key}`
        ),
        mail
      );

      // Save mail in sender Sent folder
      await set(
        ref(
          database,
          `mailboxes/${currentUser.uid}/sent/${mailRef.key}`
        ),
        mail
      );

      setSuccess("Mail sent successfully!");

      setReceiverEmail("");
      setSubject("");
      setBody("");
      setEditorKey((previous) => previous + 1);

    } catch (error) {
      console.error("Send mail error:", error);
      setError("Unable to send mail. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="mail-container py-5">
      <Card className="mail-card shadow">
        <Card.Body>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <Button
              variant="outline-secondary"
              onClick={onBack}
            >
              ← Back to Inbox
            </Button>
          </div>

          <h2 className="text-center mb-2">
            Compose Mail
          </h2>

          <p className="text-center text-muted mb-4">
            Send a mail to another registered user
          </p>

          {error && (
            <Alert variant="danger">
              {error}
            </Alert>
          )}

          {success && (
            <Alert variant="success">
              {success}
            </Alert>
          )}

          <Form onSubmit={handleSendMail}>

            <Form.Group className="mb-3">
              <Form.Label>To</Form.Label>

              <Form.Control
                type="email"
                placeholder="Enter receiver email"
                value={receiverEmail}
                onChange={(e) => setReceiverEmail(e.target.value)}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Subject</Form.Label>

              <Form.Control
                type="text"
                placeholder="Enter mail subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label>Message</Form.Label>

              <TextEditor
                key={editorKey}
                onChange={setBody}
              />
            </Form.Group>

            <div className="d-grid">
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Mail"}
              </Button>
            </div>

          </Form>

        </Card.Body>
      </Card>
    </Container>
  );
}

export default ComposeMail;
