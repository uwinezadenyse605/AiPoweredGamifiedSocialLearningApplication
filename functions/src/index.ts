import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'

admin.initializeApp()

const ADMIN_UID = 'KwOP14okJmgPlj7tWAsAG5dBRIJ3'
const ADMIN_EMAIL = 'admin@aiquizapp.com'

type Topic = 'HEALTH' | 'WELLNESS' | 'CYBER'

type RoundSeed = {
  roundId: string
  title: string
  answerPhrase: string
  clue: string
  lessonTip: string
  pointsValue: number
  character: {
    characterId: string
    displayName: string
    roleLabel: string
    moodLabel: string
    portraitSeed: string
  }
}

function ensureAdmin(context: functions.https.CallableContext) {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  if (context.auth.uid !== ADMIN_UID || context.auth.token.email !== ADMIN_EMAIL) {
    throw new functions.https.HttpsError('permission-denied', 'Admin privileges are required')
  }
}

function caesarCipher(text: string, shift: number): string {
  const safeShift = ((shift % 26) + 26) % 26
  return text
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0)
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + safeShift) % 26) + 65)
      }
      if (code >= 97 && code <= 122) {
        return String.fromCharCode(((code - 97 + safeShift) % 26) + 97)
      }
      return ch
    })
    .join('')
}

function topicShift(topic: Topic): number {
  switch (topic) {
    case 'HEALTH':
      return 3
    case 'WELLNESS':
      return 4
    case 'CYBER':
    default:
      return 5
  }
}

function missionTitle(topic: Topic): string {
  switch (topic) {
    case 'HEALTH':
      return 'Health District Cipher Run'
    case 'WELLNESS':
      return 'Wellness District Cipher Run'
    case 'CYBER':
    default:
      return 'Cyber District Cipher Run'
  }
}

function missionRounds(topic: Topic): RoundSeed[] {
  switch (topic) {
    case 'HEALTH':
      return [
        {
          roundId: 'health_hand_hygiene',
          title: 'Hand Hygiene',
          answerPhrase: 'WASH HANDS BEFORE EATING',
          clue: 'Clean hands stop germs from spreading.',
          lessonTip: 'A simple habit can prevent infection in everyday life.',
          pointsValue: 8,
          character: {
            characterId: 'mentor_ella',
            displayName: 'Ella',
            roleLabel: 'Health guardian',
            moodLabel: 'Calm',
            portraitSeed: 'mentor_ella',
          },
        },
        {
          roundId: 'health_water_safety',
          title: 'Water Safety',
          answerPhrase: 'DRINK CLEAN WATER DAILY',
          clue: 'Safe water supports strong health.',
          lessonTip: 'Health starts with what you drink each day.',
          pointsValue: 8,
          character: {
            characterId: 'nurse_ella',
            displayName: 'Nurse Ella',
            roleLabel: 'Health guide',
            moodLabel: 'Calm',
            portraitSeed: 'nurse_ella',
          },
        },
        {
          roundId: 'health_recovery_sleep',
          title: 'Recovery',
          answerPhrase: 'SLEEP HELPS THE BODY HEAL',
          clue: 'Rest gives your body time to recover.',
          lessonTip: 'Recovery and immunity both depend on rest.',
          pointsValue: 10,
          character: {
            characterId: 'mentor_ella',
            displayName: 'Ella',
            roleLabel: 'Health guide',
            moodLabel: 'Calm',
            portraitSeed: 'mentor_ella',
          },
        },
      ]
    case 'WELLNESS':
      return [
        {
          roundId: 'wellness_body_motion',
          title: 'Body Motion',
          answerPhrase: 'MOVE YOUR BODY EVERY DAY',
          clue: 'Movement keeps energy and mood balanced.',
          lessonTip: 'Daily activity supports both body and mind.',
          pointsValue: 8,
          character: {
            characterId: 'coach_musa',
            displayName: 'Musa',
            roleLabel: 'Wellness coach',
            moodLabel: 'Focused',
            portraitSeed: 'coach_musa',
          },
        },
        {
          roundId: 'wellness_focus_reset',
          title: 'Focus Reset',
          answerPhrase: 'REST HELPS YOUR MIND FOCUS',
          clue: 'Breaks help the brain work better.',
          lessonTip: 'Focus grows when the mind gets enough recovery.',
          pointsValue: 8,
          character: {
            characterId: 'coach_musa',
            displayName: 'Musa',
            roleLabel: 'Wellness coach',
            moodLabel: 'Focused',
            portraitSeed: 'coach_musa',
          },
        },
        {
          roundId: 'wellness_calm_response',
          title: 'Calm Response',
          answerPhrase: 'BREATHE BEFORE YOU REACT',
          clue: 'A pause can turn a bad moment into a better one.',
          lessonTip: 'Self-control is a skill you can practice daily.',
          pointsValue: 10,
          character: {
            characterId: 'mentor_kai',
            displayName: 'Kai',
            roleLabel: 'Mind coach',
            moodLabel: 'Focused',
            portraitSeed: 'mentor_kai',
          },
        },
      ]
    case 'CYBER':
    default:
      return [
        {
          roundId: 'cyber_link_safety',
          title: 'Link Safety',
          answerPhrase: 'VERIFY LINKS BEFORE YOU CLICK',
          clue: 'Look twice before trusting urgent messages.',
          lessonTip: 'A safe click starts with checking the source.',
          pointsValue: 8,
          character: {
            characterId: 'analyst_nia',
            displayName: 'Nia',
            roleLabel: 'Cyber analyst',
            moodLabel: 'Alert',
            portraitSeed: 'analyst_nia',
          },
        },
        {
          roundId: 'cyber_privacy',
          title: 'Privacy',
          answerPhrase: 'PRIVATE INFO SHOULD STAY PRIVATE',
          clue: 'Good privacy choices reduce risk.',
          lessonTip: 'Not every detail belongs in public chat.',
          pointsValue: 8,
          character: {
            characterId: 'analyst_nia',
            displayName: 'Nia',
            roleLabel: 'Cyber analyst',
            moodLabel: 'Alert',
            portraitSeed: 'analyst_nia',
          },
        },
        {
          roundId: 'cyber_passwords',
          title: 'Passwords',
          answerPhrase: 'USE STRONG PASSWORDS ALWAYS',
          clue: 'Strong passwords make accounts harder to break.',
          lessonTip: 'Security begins with strong account habits.',
          pointsValue: 10,
          character: {
            characterId: 'mentor_kai',
            displayName: 'Kai',
            roleLabel: 'Security mentor',
            moodLabel: 'Alert',
            portraitSeed: 'mentor_kai',
          },
        },
      ]
  }
}

export const seedCipherMissions = functions.https.onCall(async (_data, context) => {
  ensureAdmin(context)

  const topics: Topic[] = ['HEALTH', 'WELLNESS', 'CYBER']
  const batch = admin.firestore().batch()

  topics.forEach((topic) => {
    const shift = topicShift(topic)
    const rounds = missionRounds(topic).map((round) => ({
      ...round,
      encodedPhrase: caesarCipher(round.answerPhrase, shift),
    }))

    const missionDoc = {
      missionId: `${topic.toLowerCase()}_cipher_mission`,
      topic,
      title: missionTitle(topic),
      summary: 'Decode hidden phrases and unlock the lesson.',
      estimatedMinutes: 4,
      isActive: true,
      rounds,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      seededBy: context.auth?.uid || '',
      seededAt: admin.firestore.FieldValue.serverTimestamp(),
    }

    const ref = admin.firestore().collection('cipher_missions').doc(missionDoc.missionId)
    batch.set(ref, missionDoc, { merge: true })
  })

  await batch.commit()
  return { seeded: true, count: topics.length }
})

export const getUserEmail = functions.https.onCall(async (data, context) => {
  // Verify the user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated')
  }

  const { uid } = data as { uid?: string }

  if (!uid) {
    throw new functions.https.HttpsError('invalid-argument', 'UID is required')
  }

  try {
    const user = await admin.auth().getUser(uid)
    return { email: user.email || '' }
  } catch (error) {
    console.error('Error fetching user:', error)
    throw new functions.https.HttpsError('internal', 'Failed to fetch user email')
  }
})
