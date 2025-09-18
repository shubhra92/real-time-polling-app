/**
 * @swagger
 * tags:
 *   name: Votes
 *   description: Voting management
 */

// src/routes/votes.js
const express = require('express');
const prisma = require('../prisma');

const router = express.Router();

/**
 * @swagger
 * /votes:
 *   post:
 *     summary: Submit a vote for a poll option
 *     tags: [Votes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, pollOptionId]
 *             properties:
 *               userId:
 *                 type: integer
 *               pollOptionId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Vote submitted, returns updated poll results
 *       400:
 *         description: Missing required fields
 *       404:
 *         description: User or poll option not found
 *       409:
 *         description: Duplicate vote or already voted in poll
 */

/**
 * Submit a vote for a poll option.
 * POST /votes
 * Body: { userId: number, pollOptionId: number }
 */
router.post('/', async (req, res) => {
  const { userId, pollOptionId } = req.body;
  if (!userId || !pollOptionId) return res.status(400).json({ error: 'userId and pollOptionId required' });

  try {
    // Ensure user exists
    const user = await prisma.user.findUnique({ where: { id: Number(userId) }});
    if (!user) return res.status(404).json({ error: 'User not found' });

    const option = await prisma.pollOption.findUnique({
      where: { id: Number(pollOptionId) },
      include: { poll: true }
    });
    if (!option) return res.status(404).json({ error: 'Poll option not found' });

    const pollId = option.pollId;


    // Create vote
    const vote = await prisma.vote.create({
      data: {
        user: { connect: { id: Number(userId) } },
        pollOption: { connect: { id: Number(pollOptionId) } }
      }
    });


    const options = await prisma.pollOption.findMany({
      where: { pollId: pollId },
      include: { votes: true }
    });

    const result = options.map((opt) => ({
      id: opt.id,
      text: opt.text,
      voteCount: opt.votes.length
    }));


    const app = req.app;
    const io = app.get('io');
    const room = `poll_${pollId}`;
    if (io) {
      io.to(room).emit('poll-updated', { pollId, options: result });
    }

    res.status(201).json({ voteId: vote.id, pollId, options: result });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Duplicate vote' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
