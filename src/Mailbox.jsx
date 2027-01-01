
import { useEffect, useState } from "react";

import {
  Button,
  Spinner,
  Alert,
  Form,
} from "react-bootstrap";

import {
  get,
  ref,
  update,
  push,
  set,
} from "firebase/database";

import { database } from "./firebase";
import "./Mailbox.css";

const folderNames = {
  inbox: "Inbox",
  unread: "Unread",
  starred: "Starred",
  snoozed: "Snoozed",
  sent: "Sent",
  drafts: "Drafts",
  archive: "Archive",
  spam: "Spam",
  trash: "Trash",
};

const isTrue = (value) =>
  value === true || value === "true";

function Mailbox({ currentUser, onCompose, onLogout }) {
  const [activeFolder, setActiveFolder] = useState("inbox");
  const [emails, setEmails] = useState([]);
  const [selectedMail, setSelectedMail] = useState(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Reply states
  const [replyBody, setReplyBody] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState("");

  // Fetch emails from Firebase
  useEffect(() => {
    const fetchEmails = async () => {
      try {
        setLoading(true);
        setError("");
        setSelectedMail(null);

        const sourceFolder =
          activeFolder === "sent"
            ? "sent"
            : activeFolder === "drafts"
            ? "drafts"
            : "inbox";

        const snapshot = await get(
          ref(
            database,
            `mailboxes/${currentUser.uid}/${sourceFolder}`
          )
        );

        if (snapshot.exists()) {
          const mailData = snapshot.val();

          const mailList = Object.entries(mailData)
            .filter(([, mail]) => mail && typeof mail === "object")
            .map(([id, mail]) => ({
              id,
              ...mail,
            }));

          mailList.sort(
            (a, b) =>
              (Number(b.sentAt) || 0) -
              (Number(a.sentAt) || 0)
          );

          setEmails(mailList);
        } else {
          setEmails([]);
        }
      } catch (error) {
        console.error("Fetch emails error:", error);
        setEmails([]);
        setError("Unable to load emails.");
      } finally {
        setLoading(false);
      }
    };

    fetchEmails();
  }, [activeFolder, currentUser.uid, refreshKey]);

  // Check whether email is snoozed
  const isSnoozed = (mail) =>
    Number(mail.snoozedUntil) > Date.now();

  // Check whether email is visible in Inbox
  const isInboxMail = (mail) =>
    !isTrue(mail.isArchived) &&
    !isTrue(mail.isSpam) &&
    !isTrue(mail.isDeleted) &&
    !isSnoozed(mail);

  // Filter emails according to selected folder
  const folderEmails = emails.filter((mail) => {
    switch (activeFolder) {
      case "inbox":
        return isInboxMail(mail);

      case "unread":
        return (
          !isTrue(mail.isRead) &&
          isInboxMail(mail)
        );

      case "starred":
        return (
          isTrue(mail.isStarred) &&
          !isTrue(mail.isDeleted)
        );

      case "snoozed":
        return (
          isSnoozed(mail) &&
          !isTrue(mail.isDeleted)
        );

      case "sent":
        return !isTrue(mail.isDeleted);

      case "drafts":
        return true;

      case "archive":
        return (
          isTrue(mail.isArchived) &&
          !isTrue(mail.isDeleted)
        );

      case "spam":
        return (
          isTrue(mail.isSpam) &&
          !isTrue(mail.isDeleted)
        );

      case "trash":
        return isTrue(mail.isDeleted);

      default:
        return false;
    }
  });

  // Search emails
  const filteredEmails = folderEmails.filter((mail) => {
    const searchText = search.toLowerCase();

    return (
      mail.senderEmail?.toLowerCase().includes(searchText) ||
      mail.receiverEmail?.toLowerCase().includes(searchText) ||
      mail.subject?.toLowerCase().includes(searchText) ||
      mail.body?.toLowerCase().includes(searchText)
    );
  });

  // Get Firebase path for current email
  const getMailPath = (mail) => {
    const sourceFolder =
      activeFolder === "sent" ? "sent" : "inbox";

    return `mailboxes/${currentUser.uid}/${sourceFolder}/${mail.id}`;
  };

  // Update email properties in Firebase
  const handleMailUpdate = async (mail, changes) => {
    try {
      setError("");

      await update(
        ref(database, getMailPath(mail)),
        changes
      );

      setEmails((previousEmails) =>
        previousEmails.map((item) =>
          item.id === mail.id
            ? { ...item, ...changes }
            : item
        )
      );

      setSelectedMail((previousMail) =>
        previousMail?.id === mail.id
          ? { ...previousMail, ...changes }
          : previousMail
      );
    } catch (error) {
      console.error("Update mail error:", error);
      setError("Unable to update email. Please try again.");
    }
  };

  // Open email and mark it as read
  const handleOpenMail = async (mail) => {
    setSelectedMail(mail);
    setReplyBody("");
    setReplyError("");

    if (
      activeFolder !== "sent" &&
      !isTrue(mail.isRead)
    ) {
      await handleMailUpdate(mail, {
        isRead: true,
      });
    }
  };

  // Star or unstar email
  const handleStar = (mail) => {
    handleMailUpdate(mail, {
      isStarred: !isTrue(mail.isStarred),
    });
  };

  // Mark read or unread
  const handleReadStatus = (mail) => {
    handleMailUpdate(mail, {
      isRead: !isTrue(mail.isRead),
    });
  };

  // Archive email
  const handleArchive = (mail) => {
    handleMailUpdate(mail, {
      isArchived: !isTrue(mail.isArchived),
      isSpam: false,
      snoozedUntil: 0,
    });
  };

  // Move email to spam
  const handleSpam = (mail) => {
    handleMailUpdate(mail, {
      isSpam: !isTrue(mail.isSpam),
      isArchived: false,
      snoozedUntil: 0,
    });
  };

  // Move email to trash
  const handleDelete = (mail) => {
    handleMailUpdate(mail, {
      isDeleted: true,
      isArchived: false,
      isSpam: false,
      snoozedUntil: 0,
    });
  };

  // Restore email from trash
  const handleRestore = (mail) => {
    handleMailUpdate(mail, {
      isDeleted: false,
    });
  };

  // Snooze email for 24 hours
  const handleSnooze = (mail) => {
    handleMailUpdate(mail, {
      snoozedUntil: Date.now() + 24 * 60 * 60 * 1000,
    });
  };

  // Remove snooze
  const handleUnsnooze = (mail) => {
    handleMailUpdate(mail, {
      snoozedUntil: 0,
    });
  };

  // Send Reply
  const handleReply = async () => {
    if (!replyBody.trim()) {
      setReplyError("Please write a reply.");
      return;
    }

    if (!selectedMail?.senderUid) {
      setReplyError("Original sender information is missing.");
      return;
    }

    try {
      setReplyLoading(true);
      setReplyError("");

      // Get original sender details
      const receiverSnapshot = await get(
        ref(database, `users/${selectedMail.senderUid}`)
      );

      if (!receiverSnapshot.exists()) {
        setReplyError("Original sender not found.");
        return;
      }

      const receiverEmail = receiverSnapshot.val().email;

      if (!receiverEmail) {
        setReplyError("Original sender email not found.");
        return;
      }

      // Generate unique email ID
      const mailRef = push(ref(database, "mailboxes"));

      // Create reply email
      const replyMail = {
        senderUid: currentUser.uid,
        senderEmail: currentUser.email,
        receiverUid: selectedMail.senderUid,
        receiverEmail,
        subject: selectedMail.subject?.startsWith("Re:")
          ? selectedMail.subject
          : `Re: ${selectedMail.subject || "(No Subject)"}`,
        body: replyBody,
        sentAt: Date.now(),
        isRead: false,
        isStarred: false,
        isArchived: false,
        isSpam: false,
        isDeleted: false,
        snoozedUntil: 0,
      };

      // Save reply in receiver Inbox and sender Sent
      await Promise.all([
        set(
          ref(
            database,
            `mailboxes/${selectedMail.senderUid}/inbox/${mailRef.key}`
          ),
          replyMail
        ),

        set(
          ref(
            database,
            `mailboxes/${currentUser.uid}/sent/${mailRef.key}`
          ),
          replyMail
        ),
      ]);

      setReplyBody("");
      setReplyError("");

      alert("Reply sent successfully!");

      // Refresh mailbox
      setRefreshKey((previous) => previous + 1);

    } catch (error) {
      console.error("Reply error:", error);
      setReplyError("Unable to send reply. Please try again.");
    } finally {
      setReplyLoading(false);
    }
  };

  // Unread count
  const unreadCount = emails.filter(
    (mail) =>
      !isTrue(mail.isRead) &&
      isInboxMail(mail)
  ).length;

  // Folder sidebar item
  const renderFolder = (folder, icon) => (
    <button
      key={folder}
      className={
        activeFolder === folder
          ? "sidebar-item active"
          : "sidebar-item"
      }
      onClick={() => setActiveFolder(folder)}
    >
      <span>
        {icon} {folderNames[folder]}
      </span>

      {folder === "inbox" && unreadCount > 0 && (
        <span>{unreadCount}</span>
      )}
    </button>
  );

  // Email action buttons
  const renderMailActions = (mail) => (
    <div className="d-flex flex-wrap gap-2 mt-3">

      <Button
        size="sm"
        variant="outline-warning"
        onClick={(e) => {
          e.stopPropagation();
          handleStar(mail);
        }}
      >
        {isTrue(mail.isStarred) ? "★ Unstar" : "☆ Star"}
      </Button>

      {activeFolder !== "sent" && (
        <Button
          size="sm"
          variant="outline-primary"
          onClick={(e) => {
            e.stopPropagation();
            handleReadStatus(mail);
          }}
        >
          {isTrue(mail.isRead) ? "Mark Unread" : "Mark Read"}
        </Button>
      )}

      {activeFolder === "trash" ? (
        <Button
          size="sm"
          variant="success"
          onClick={(e) => {
            e.stopPropagation();
            handleRestore(mail);
          }}
        >
          Restore
        </Button>
      ) : (
        <>
          <Button
            size="sm"
            variant="outline-secondary"
            onClick={(e) => {
              e.stopPropagation();
              handleArchive(mail);
            }}
          >
            {isTrue(mail.isArchived) ? "Unarchive" : "Archive"}
          </Button>

          <Button
            size="sm"
            variant="outline-danger"
            onClick={(e) => {
              e.stopPropagation();
              handleSpam(mail);
            }}
          >
            {isTrue(mail.isSpam) ? "Not Spam" : "Spam"}
          </Button>

          <Button
            size="sm"
            variant="outline-danger"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(mail);
            }}
          >
            Delete
          </Button>
        </>
      )}

      {activeFolder === "snoozed" ? (
        <Button
          size="sm"
          variant="outline-info"
          onClick={(e) => {
            e.stopPropagation();
            handleUnsnooze(mail);
          }}
        >
          Unsnooze
        </Button>
      ) : (
        activeFolder !== "sent" &&
        activeFolder !== "trash" && (
          <Button
            size="sm"
            variant="outline-info"
            onClick={(e) => {
              e.stopPropagation();
              handleSnooze(mail);
            }}
          >
            Snooze 24h
          </Button>
        )
      )}

    </div>
  );

  return (
    <div className="mail-app">

      {/* Top Header */}
      <header className="mail-topbar">

        <div className="mail-logo">
          Mail Box Client
        </div>

        <div className="mail-search">
          <Form.Control
            type="text"
            placeholder="Search messages, subjects or people"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="mail-user">
          <span>{currentUser.email}</span>

          <Button
            variant="light"
            size="sm"
            onClick={onLogout}
          >
            Logout
          </Button>
        </div>

      </header>

      <div className="mail-layout">

        {/* Sidebar */}
        <aside className="mail-sidebar">

          <Button
            className="compose-button"
            onClick={onCompose}
          >
            + Compose
          </Button>

          <div className="sidebar-menu">

            {renderFolder("inbox", "📥")}
            {renderFolder("unread", "✉️")}
            {renderFolder("starred", "⭐")}
            {renderFolder("snoozed", "⏰")}

            <hr />

            {renderFolder("sent", "📤")}
            {renderFolder("drafts", "📝")}

            <hr />

            {renderFolder("archive", "📦")}
            {renderFolder("spam", "🚫")}
            {renderFolder("trash", "🗑️")}

          </div>

          <div className="sidebar-account">
            <small>Logged in as</small>
            <p>{currentUser.email}</p>
          </div>

        </aside>

        {/* Main Mail Area */}
        <main className="mail-main">

          <div className="mail-toolbar">

            <h3>{folderNames[activeFolder]}</h3>

            <Button
              variant="outline-secondary"
              size="sm"
              onClick={() =>
                setRefreshKey((previous) => previous + 1)
              }
            >
              ↻ Refresh
            </Button>

          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              onClose={() => setError("")}
            >
              {error}
            </Alert>
          )}

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />
            </div>
          ) : selectedMail ? (

            /* Open Email */
            <div className="opened-mail">

              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => {
                  setSelectedMail(null);
                  setReplyBody("");
                  setReplyError("");
                }}
              >
                ← Back to {folderNames[activeFolder]}
              </Button>

              <h3 className="mt-4">
                {selectedMail.subject}
              </h3>

              <hr />

              <p>
                <strong>From:</strong>{" "}
                {selectedMail.senderEmail}
              </p>

              <p>
                <strong>To:</strong>{" "}
                {selectedMail.receiverEmail}
              </p>

              <p>
                <strong>Date:</strong>{" "}
                {new Date(
                  selectedMail.sentAt
                ).toLocaleString()}
              </p>

              <hr />

              {renderMailActions(selectedMail)}

              <hr />

              <div
                className="mail-message"
                dangerouslySetInnerHTML={{
                  __html: selectedMail.body,
                }}
              />

              {/* Reply Section */}
              {activeFolder !== "sent" &&
                activeFolder !== "trash" && (
                  <div className="mt-4">

                    <hr />

                    <h5>Reply</h5>

                    <p>
                      <strong>To:</strong>{" "}
                      {selectedMail.senderEmail}
                    </p>

                    {replyError && (
                      <Alert variant="danger">
                        {replyError}
                      </Alert>
                    )}

                    <Form.Group className="mb-3">
                      <Form.Control
                        as="textarea"
                        rows={5}
                        placeholder="Write your reply..."
                        value={replyBody}
                        onChange={(e) =>
                          setReplyBody(e.target.value)
                        }
                      />
                    </Form.Group>

                    <Button
                      variant="primary"
                      onClick={handleReply}
                      disabled={replyLoading}
                    >
                      {replyLoading ? (
                        <>
                          <Spinner
                            size="sm"
                            animation="border"
                            className="me-2"
                          />
                          Sending...
                        </>
                      ) : (
                        "Send Reply"
                      )}
                    </Button>

                  </div>
                )}

            </div>

          ) : filteredEmails.length === 0 ? (

            <div className="empty-mail">
              <div>📭</div>

              <h5>No emails found</h5>

              <p>
                {activeFolder === "drafts"
                  ? "Draft saving is not implemented yet."
                  : "Your messages will appear here."}
              </p>
            </div>

          ) : (

            /* Email List */
            <div className="email-list">

              {filteredEmails.map((mail) => (

                <div
                  key={mail.id}
                  className="email-row"
                  onClick={() => handleOpenMail(mail)}
                >

                  <div className="email-sender">
                    {activeFolder === "sent"
                      ? mail.receiverEmail
                      : mail.senderEmail}
                  </div>

                  <div className="email-content">

                    <strong>
                      {!isTrue(mail.isRead) &&
                        activeFolder !== "sent" && (
                          <span>● </span>
                        )}

                      {mail.subject}
                    </strong>

                    <span>
                      {" — "}
                      {mail.body
                        ?.replace(/<[^>]*>/g, " ")
                        .trim()
                        .slice(0, 100)}
                    </span>

                  </div>

                  <div className="email-date">
                    {isTrue(mail.isStarred) && "⭐ "}

                    {mail.sentAt
                      ? new Date(
                          mail.sentAt
                        ).toLocaleDateString()
                      : ""}
                  </div>

                  {renderMailActions(mail)}

                </div>

              ))}

            </div>

          )}

        </main>
      </div>
    </div>
  );
}

export default Mailbox;
