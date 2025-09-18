/**
 * @swagger
 * tags:
 *   name: Polls
 *   description: Poll management
 */

// src/routes/polls.js
const express = require('express');
const prisma = require('../prisma');

const router = express.Router();

/**
 * @swagger
 * /polls:
 *   post:
 *     summary: Create a new poll
 *     tags: [Polls]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [question, creatorId, options]
 *             properties:
 *               question:
 *                 type: string
 *               creatorId:
 *                 type: integer
 *               options:
 *                 type: array
 *                 items:
 *                   type: string
 *               isPublished:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Poll created
 *       400:
 *         description: Invalid input
 */

/**
 * Create a poll (with options)
 * Body: { question: string, creatorId: number, options: [ "opt1", "opt2", ... ], isPublished?: boolean }
 */
router.post('/', async (req, res) => {
  try {
    const { question, creatorId, options, isPublished = false } = req.body;
    if (!question || !creatorId || !Array.isArray(options) || options.length === 0) {
      return res.status(400).json({ error: 'question, creatorId and non-empty options required' });
    }

    const poll = await prisma.poll.create({
      data: {
        question,
        isPublished,
        creator: { connect: { id: creatorId } },
        options: {
          create: options.map((text) => ({ text }))
        }
      },
      include: { options: true }
    });

    res.status(201).json(poll);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * @swagger
 * /polls/{id}:
 *   get:
 *     summary: Get poll details by ID (with options and vote counts)
 *     tags: [Polls]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Poll details
 *       404:
 *         description: Poll not found
 */

// Get a poll by id including options and vote counts
router.get('/:id', async (req, res) => {
  const pollId = Number(req.params.id);
  try {
    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        options: {
          include: {
            votes: { select: { id: true } }
          }
        },
        creator: { select: { id: true, name: true, email: true } }
      }
    });

    if (!poll) return res.status(404).json({ error: 'Poll not found' });

    const optionsWithCounts = poll.options.map((opt) => ({
      id: opt.id,
      text: opt.text,
      voteCount: opt.votes.length
    }));

    res.json({
      id: poll.id,
      question: poll.question,
      isPublished: poll.isPublished,
      creator: poll.creator,
      createdAt: poll.createdAt,
      updatedAt: poll.updatedAt,
      options: optionsWithCounts
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * @swagger
 * /polls/{id}/options:
 *   post:
 *     summary: Add a new option to a poll
 *     tags: [Polls]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text:
 *                 type: string
 *     responses:
 *       201:
 *         description: Option created
 *       400:
 *         description: Missing text field
 */

// Add an option to an existing poll
router.post('/:id/options', async (req, res) => {
  const pollId = Number(req.params.id);
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'text required' });

  try {
    const option = await prisma.pollOption.create({
      data: { text, poll: { connect: { id: pollId } } }
    });
    res.status(201).json(option);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
