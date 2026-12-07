import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import type { CommunityQuestion, CommunityAnswer } from '@/api/community';
import { voteAnswer, submitAnswer, voteQuestion } from '@/api/community';
import { useCommunityStore } from '@/store/community.store';

function VerifiedBadge() {
  return (
    <View style={s.verifiedBadge}>
      <Svg width={11} height={11} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 2l2.4 4.8 5.3.8-3.85 3.75.91 5.3L12 14.25l-4.76 2.38.91-5.3L4.3 7.6l5.3-.8z"
          fill="#fff"
        />
      </Svg>
      <Text style={s.verifiedText}>Verified</Text>
    </View>
  );
}

function VoteButton({
  direction,
  count,
  active,
  onPress,
}: {
  direction: 'up' | 'down';
  count: number;
  active: boolean;
  onPress: () => void;
}) {
  const color = active
    ? direction === 'up' ? colors.success : colors.danger
    : colors.textMuted;
  return (
    <TouchableOpacity style={s.voteBtn} onPress={onPress} activeOpacity={0.7}>
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        {direction === 'up' ? (
          <Polyline points="18 15 12 9 6 15" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Polyline points="6 9 12 15 18 9" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        )}
      </Svg>
      <Text style={[s.voteCount, { color }]}>{count}</Text>
    </TouchableOpacity>
  );
}

function AnswerRow({ answer }: { answer: CommunityAnswer }) {
  const applyVote = useCommunityStore((s) => s.applyVote);
  const [voting, setVoting] = useState(false);

  const handleVote = async (direction: 1 | -1) => {
    if (voting) return;
    const next: 1 | -1 | 0 = answer.userVote === direction ? 0 : direction;
    // Optimistic update
    const optimisticUp   = answer.upvotes   + (next === 1  ? 1 : answer.userVote === 1  ? -1 : 0);
    const optimisticDown = answer.downvotes + (next === -1 ? 1 : answer.userVote === -1 ? -1 : 0);
    applyVote(answer.id, optimisticUp, optimisticDown, next === 0 ? null : next);
    setVoting(true);
    try {
      const res = await voteAnswer(answer.id, next);
      applyVote(answer.id, res.upvotes, res.downvotes, res.userVote);
    } catch {
      // Revert optimistic update on failure
      applyVote(answer.id, answer.upvotes, answer.downvotes, answer.userVote);
    } finally {
      setVoting(false);
    }
  };

  return (
    <View style={[s.answerRow, answer.isVerified && s.answerRowVerified]}>
      <View style={s.answerHeader}>
        <View style={s.answerMeta}>
          <Text style={s.answerAuthor}>{answer.authorName}</Text>
          {answer.isVerified && <VerifiedBadge />}
        </View>
        <View style={s.votes}>
          <VoteButton
            direction="up"
            count={answer.upvotes}
            active={answer.userVote === 1}
            onPress={() => handleVote(1)}
          />
          <VoteButton
            direction="down"
            count={answer.downvotes}
            active={answer.userVote === -1}
            onPress={() => handleVote(-1)}
          />
        </View>
      </View>
      <Text style={s.answerBody}>{answer.body}</Text>
    </View>
  );
}

interface Props {
  question: CommunityQuestion;
  expanded?: boolean;
  onPress?: () => void;
}

export function QuestionCard({ question, expanded = false, onPress }: Props) {
  const addAnswer = useCommunityStore((s) => s.addAnswer);
  const applyQuestionVote = useCommunityStore((s) => s.applyQuestionVote);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [voting, setVoting] = useState(false);

  const handleQuestionVote = async () => {
    if (voting) return;
    // Optimistic
    const optimisticVoted = !question.userVoted;
    const optimisticUpvotes = question.upvotes + (optimisticVoted ? 1 : -1);
    applyQuestionVote(question.id, optimisticUpvotes, optimisticVoted);
    setVoting(true);
    try {
      const res = await voteQuestion(question.id);
      applyQuestionVote(question.id, res.upvotes, res.userVoted);
    } catch {
      applyQuestionVote(question.id, question.upvotes, question.userVoted);
    } finally {
      setVoting(false);
    }
  };

  const handleReply = async () => {
    const body = replyText.trim();
    if (!body || submitting) return;
    setSubmitting(true);
    try {
      const answer = await submitAnswer(question.id, body);
      addAnswer(question.id, answer);
      setReplyText('');
    } catch {
      // non-fatal
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <TouchableOpacity
      style={s.card}
      onPress={onPress}
      activeOpacity={onPress ? 0.75 : 1}
    >
      {/* Tags */}
      {question.tags.length > 0 && (
        <View style={s.tags}>
          {question.tags.map((tag) => (
            <View key={tag} style={s.tag}>
              <Text style={s.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={s.title}>{question.title}</Text>

      {expanded && question.body ? (
        <Text style={s.body}>{question.body}</Text>
      ) : null}

      <View style={s.footer}>
        <Text style={s.meta}>{question.authorName}</Text>
        <View style={s.footerRight}>
          {/* Question upvote */}
          <TouchableOpacity
            style={[s.qVoteBtn, question.userVoted && s.qVoteBtnActive]}
            onPress={handleQuestionVote}
            activeOpacity={0.7}
          >
            <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
              <Polyline
                points="18 15 12 9 6 15"
                stroke={question.userVoted ? colors.primary : colors.textMuted}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <Text style={[s.qVoteCount, question.userVoted && s.qVoteCountActive]}>
              {question.upvotes}
            </Text>
          </TouchableOpacity>
          <Text style={s.answerCountText}>
            {question.answers.length} {question.answers.length === 1 ? 'answer' : 'answers'}
          </Text>
        </View>
      </View>

      {expanded && question.answers.length > 0 && (
        <View style={s.answers}>
          {question.answers.map((a) => (
            <AnswerRow key={a.id} answer={a} />
          ))}
        </View>
      )}

      {expanded && (
        <View style={s.replyRow}>
          <TextInput
            style={s.replyInput}
            placeholder="Write a reply…"
            placeholderTextColor={colors.textMuted}
            value={replyText}
            onChangeText={setReplyText}
            multiline
          />
          <TouchableOpacity
            style={[s.replyBtn, (!replyText.trim() || submitting) && s.replyBtnDisabled]}
            onPress={handleReply}
            disabled={!replyText.trim() || submitting}
            activeOpacity={0.8}
          >
            {submitting
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={s.replyBtnText}>Reply</Text>}
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  tag: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
  title: { ...typography.label, color: colors.text, fontSize: 15, lineHeight: 22 },
  body: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs, lineHeight: 22 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  meta: { ...typography.caption, color: colors.textMuted },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  answerCountText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  qVoteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: colors.bg,
    borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4,
    borderWidth: 1, borderColor: colors.border,
  },
  qVoteBtnActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  qVoteCount: { ...typography.caption, fontWeight: '700', color: colors.textMuted },
  qVoteCountActive: { color: colors.primary },

  // Answers
  answers: { marginTop: spacing.md, gap: spacing.sm },
  answerRow: {
    backgroundColor: colors.bg,
    borderRadius: 10,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  answerRowVerified: {
    borderColor: colors.success + '60',
    backgroundColor: colors.successLight,
  },
  answerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  answerMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  answerAuthor: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  answerBody: { ...typography.bodySmall, color: colors.text, lineHeight: 20 },

  // Verified badge
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.success,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  verifiedText: { fontSize: 10, fontWeight: '700', color: '#fff' },

  // Votes
  votes: { flexDirection: 'row', gap: spacing.sm },
  voteBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  voteCount: { ...typography.caption, fontWeight: '700' },

  // Reply
  replyRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  replyInput: {
    flex: 1,
    ...typography.bodySmall,
    color: colors.text,
    backgroundColor: colors.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    maxHeight: 80,
  },
  replyBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minWidth: 60,
    alignItems: 'center',
  },
  replyBtnDisabled: { backgroundColor: colors.border },
  replyBtnText: { ...typography.caption, color: '#fff', fontWeight: '700' },
});
