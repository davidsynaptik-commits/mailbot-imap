require('dotenv').config();
const express = require('express');
const { ImapFlow } = require('imapflow');

const app = express();
app.use(express.json());

// Route pour déplacer un email
app.post('/move-email', async (req, res) => {
  const { messageId, targetFolder } = req.body;

  if (!messageId || !targetFolder) {
    return res.status(400).json({
      success: false,
      error: "messageId et targetFolder sont obligatoires."
    });
  }

  const client = new ImapFlow({
    host: process.env.IMAP_HOST,
    port: Number(process.env.IMAP_PORT),
    secure: process.env.IMAP_SECURE === 'true',
    auth: {
      user: process.env.IMAP_USER,
      pass: process.env.IMAP_PASS
    }
  });

  try {
    await client.connect();

    // On ouvre la INBOX
    await client.mailboxOpen("INBOX");

    // On recherche par Message-ID (header)
    const search = await client.search({
      header: { "message-id": messageId }
    });

    if (!search || search.length === 0) {
      await client.logout();
      return res.status(404).json({
        success: false,
        error: "Email non trouvé",
        messageId
      });
    }

    const seq = search[0];

    // Déplacement
    await client.messageMove(seq, targetFolder);

    await client.logout();

    return res.json({
      success: true,
      moved: true,
      messageId,
      targetFolder
    });

  } catch (err) {
    try { await client.logout(); } catch {}
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log("Mailbot IMAP en écoute sur le port " + PORT)
);