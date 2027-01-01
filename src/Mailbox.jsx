
import { useEffect, useState } from "react";
import {
  Container,
  Card,
  Button,
  ListGroup,
  Spinner,
  Alert,
} from "react-bootstrap";

import { get, ref } from "firebase/database";
import { database } from "./firebase";

import "./Mailbox.css";

function Mailbox({ currentUser, onCompose, onLogout }) {
  const [activeFolder, setActiveFolder] = useState("inbox");
  const [emails, setEmails] = useState([]);
  const [selectedMail, setSelectedMail] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch Inbox or Sent emails
  const fetchEmails = async () => {
    try {
      setLoading(true);
      setError("");
      setSelectedMail(null);

      const snapshot = await get(
        ref(
          database,
          `mailboxes/${currentUser.uid}/${activeFolder}`
        )
      );

      if (snapshot.exists()) {
        const mailData = snapshot.val();

        const mailList = Object.entries(mailData).map(
          ([id, mail]) => ({
            id,
            ...mail,
          })
        );

        mailList.sort((a, b) => b.sentAt - a.sentAt);

        setEmails(mailList);
      } else {
        setEmails([]);
      }
    } catch (error) {
      console.error("Fetch emails error:", error);
      setError("Unable to load emails.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, [activeFolder, currentUser.uid]);

  return (
    <Container className="mailbox-container py-4">
      <Card className="mailbox-card shadow">
        <Card.Body>

          {/* Header */}
          <div className="mailbox-header">
            <div>
              <h2>Mail Box Client</h2>
              <p className="text-muted">
                {currentUser.email}
              </p>
            </div>

            <Button
              variant="danger"
              onClick={onLogout}
            >
              Logout
            </Button>
          </div>

          {/* Navigation */}
          <div className="mailbox-navigation">
            <Button
              variant={
                activeFolder === "inbox"
                  ? "primary"
                  : "outline-primary"
              }
              onClick={() => setActiveFolder("inbox")}
            >
              Inbox
            </Button>

            <Button
              variant={
                activeFolder === "sent"
                  ? "primary"
                  : "outline-primary"
              }
              onClick={() => setActiveFolder("sent")}
            >
              Sent
            </Button>

            <Button
              variant="success"
              onClick={onCompose}
            >
              Compose Mail
            </Button>
          </div>

          <h4 className="mt-4 mb-3">
            {activeFolder === "inbox"
              ? "Inbox Messages"
              : "Sent Messages"}
          </h4>

          {error && (
            <Alert variant="danger">
              {error}
            </Alert>
          )}

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />
            </div>
          ) : emails.length === 0 ? (
            <p className="text-muted text-center py-4">
              No emails found.
            </p>
          ) : (
            <ListGroup>
              {emails.map((mail) => (
                <ListGroup.Item
                  key={mail.id}
                  action
                  active={selectedMail?.id === mail.id}
                  onClick={() => setSelectedMail(mail)}
                >
                  <strong>
                    {activeFolder === "inbox"
                      ? `From: ${mail.senderEmail}`
                      : `To: ${mail.receiverEmail}`}
                  </strong>

                  <div>{mail.subject}</div>

                  <small>
                    {new Date(mail.sentAt).toLocaleString()}
                  </small>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}

          {/* Selected Email */}
          {selectedMail && (
            <Card className="mt-4">
              <Card.Body>
                <h4>{selectedMail.subject}</h4>

                <p>
                  <strong>From:</strong>{" "}
                  {selectedMail.senderEmail}
                </p>

                <p>
                  <strong>To:</strong>{" "}
                  {selectedMail.receiverEmail}
                </p>

                <hr />

                <div
                  className="mail-message"
                  dangerouslySetInnerHTML={{
                    __html: selectedMail.body,
                  }}
                />

                <Button
                  variant="secondary"
                  className="mt-3"
                  onClick={() => setSelectedMail(null)}
                >
                  Close
                </Button>
              </Card.Body>
            </Card>
          )}

        </Card.Body>
      </Card>
    </Container>
  );
}

export default Mailbox;
