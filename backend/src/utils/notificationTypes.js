const NOTIFICATION_TYPES = Object.freeze({
  JOIN_REQUEST: "join_request",
  REQUEST_ACCEPTED: "request_accepted",
  REQUEST_REJECTED: "request_rejected",
  PARTICIPANT_LEFT: "participant_left",
  EVENT_UPDATED: "event_updated",
  EVENT_CANCELLED: "event_cancelled",
  CONNECTION_REQUEST: "connection_request",
  CONNECTION_ACCEPTED: "connection_accepted",
});

module.exports = NOTIFICATION_TYPES;
