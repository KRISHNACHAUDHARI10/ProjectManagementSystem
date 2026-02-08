const mongoose = require('mongoose');

const agendaItemSchema = new mongoose.Schema({
    title: { type: String, required: true },
    duration: { type: Number, default: 15 } 
});

const meetingAgendaSchema = new mongoose.Schema({
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    title: { type: String, required: true },
    topicArea: { type: String, enum: ['Planning', 'Development', 'Stakeholder', 'Technical', 'Budget', 'Other'], default: 'Other' },
    location: { type: String, required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true }, 
    moderator: { type: String, required: true },
    duration: { type: String }, 
    participants: { type: String }, 
    description: { type: String },
    agendaItems: [agendaItemSchema],
    status: { type: String, enum: ['Upcoming', 'Completed', 'Cancelled'], default: 'Upcoming' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, {
    timestamps: true 
});

module.exports = mongoose.model('MeetingAgenda', meetingAgendaSchema);
