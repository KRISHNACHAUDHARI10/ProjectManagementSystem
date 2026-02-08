const mongoose = require('mongoose');

const meetingMinutesSchema = new mongoose.Schema({
    meetingAgenda: { type: mongoose.Schema.Types.ObjectId, ref: 'MeetingAgenda', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    discussionNotes: [{
        agendaItemTitle: String,
        notes: { type: String, default: '' }
    }],
    actionItems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ActionItem' }],
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now }
}, {
    timestamps: true
});

module.exports = mongoose.model('MeetingMinutes', meetingMinutesSchema);
