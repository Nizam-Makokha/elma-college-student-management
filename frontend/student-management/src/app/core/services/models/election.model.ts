
export type ElectionStatus =
  | 'DRAFT'
  | 'NOMINATIONS_OPEN'
  | 'NOMINATIONS_CLOSED'
  | 'VOTING_OPEN'
  | 'VOTING_CLOSED'
  | 'RESULTS_PUBLISHED'
  | 'CANCELLED';

export type CandidateApplicationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface ElectionPosition {
  id: number;
  election: number;
  title: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Election {
  id: number;
  title: string;
  description: string;
  academic_year: string;
  nomination_start: string | null;
  nomination_end: string | null;
  voting_start: string | null;
  voting_end: string | null;
  status: ElectionStatus;
  created_by: number;
  created_by_name: string;
  positions: ElectionPosition[];
  created_at: string;
  updated_at: string;
}

export interface ElectionPayload {
  title: string;
  description: string;
  academic_year: string;
  nomination_start: string | null;
  nomination_end: string | null;
  voting_start: string | null;
  voting_end: string | null;
}

export interface ElectionPositionPayload {
  election: number;
  title: string;
  description: string;
  display_order: number;
  is_active: boolean;
}

export interface CandidateApplication {
  id: number;
  election: number;
  election_title: string;
  position: number;
  position_title: string;
  student: number;
  student_name: string;
  admission_number: string;
  manifesto: string;
  status: CandidateApplicationStatus;
  submitted_at: string;
  reviewed_by: number | null;
  reviewed_at: string | null;
  rejection_reason: string;
}

export interface CandidateApplicationPayload {
  election: number;
  position: number;
  manifesto: string;
}

export interface CandidateReviewPayload {
  status: 'APPROVED' | 'REJECTED';
  rejection_reason?: string;
}

export interface VoterEligibility {
  election_id: number;
  election_title: string;
  is_registered: boolean;
  is_eligible: boolean;
  has_voted: boolean;
  can_vote_now: boolean;
  election_status: ElectionStatus;
}

export interface VoterRegistrationResponse {
  message: string;
  election_id: number;
  eligible_voters: number;
  new_registrations: number;
  marked_ineligible: number;
}

export interface ElectionTurnout {
  election_id: number;
  total_registered: number;
  eligible_voters: number;
  votes_cast: number;
  turnout_percentage: number;
}

export interface CandidateResult {
  candidate_id: number;
  candidate_name: string;
  votes: number;
  percentage: number;
}

export interface PositionResult {
  position_id: number;
  position_title: string;
  total_votes: number;
  candidates: CandidateResult[];
}

export interface ElectionResults {
  election_id: number;
  election_title: string;
  status: ElectionStatus;
  positions: PositionResult[];
}

export interface ElectionAuditLog {
  id: number;
  election: number | null;
  election_title: string | null;
  actor: number | null;
  actor_username: string | null;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}
