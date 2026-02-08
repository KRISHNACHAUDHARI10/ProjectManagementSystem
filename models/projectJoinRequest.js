const mongoose = require('mongoose');

const projectJoinRequestSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);


projectJoinRequestSchema.index({ project: 1, user: 1 }, { unique: true });

const ProjectJoinRequest = mongoose.model('ProjectJoinRequest', projectJoinRequestSchema);

module.exports = ProjectJoinRequest;
