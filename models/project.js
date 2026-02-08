const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Planning', 'Active', 'Completed', 'On Hold', 'Cancelled'],
      default: 'Planning',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    projectLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    teamMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    displayId: {
      type: String,
      unique: true,
    },
    objectives: [
      {
        title: String,
        description: String,
        status: {
          type: String,
          enum: ['Planned', 'In Progress', 'Completed'],
          default: 'Planned',
        },
        targetDate: Date,
        keyResults: [
          {
            title: String,
            current: { type: Number, default: 0 },
            target: { type: Number, required: true },
            unit: String,
            status: {
              type: String,
              enum: ['Not Started', 'In Progress', 'Completed'],
              default: 'Not Started',
            },
          },
        ],
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to generate a human-readable displayId if not present
projectSchema.pre('save', async function () {
  if (!this.displayId) {
    const randomStr = Math.random().toString(36).substring(2, 7).toUpperCase();
    this.displayId = `PROJ-${randomStr}`;
  }
});

const Project = mongoose.model('Project', projectSchema);

module.exports = Project;
