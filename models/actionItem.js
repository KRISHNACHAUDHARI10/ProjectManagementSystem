const mongoose = require('mongoose');

const actionItemSchema = new mongoose.Schema({
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    meetingMinutes: { type: mongoose.Schema.Types.ObjectId, ref: 'MeetingMinutes' },
    description: { type: String, required: true },
    responsible: { type: String, required: true }, // Simple string for now, could be User ref later
    dueDate: { type: Date },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' }
}, {
    timestamps: true
});

module.exports = mongoose.model('ActionItem', actionItemSchema);
