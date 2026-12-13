export function splitEqually(totalCents, participantCount) {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0 || !Number.isInteger(participantCount) || participantCount < 1) return []
  const baseShare = Math.floor(totalCents / participantCount)
  const extraCents = totalCents % participantCount
  return Array.from({ length: participantCount }, (_, index) => baseShare + (index < extraCents ? 1 : 0))
}

export function customSharesMatchTotal(totalCents, shares) {
  return Number.isSafeInteger(totalCents) &&
    totalCents > 0 &&
    shares.length > 0 &&
    shares.every((share) => Number.isSafeInteger(share) && share >= 0) &&
    shares.reduce((sum, share) => sum + share, 0) === totalCents
}

export function calculateSettlement(participants, shares, contributions) {
  const totalCents = shares.reduce((sum, amount) => sum + amount, 0)
  if (
    participants.length < 2 ||
    participants.length !== shares.length ||
    participants.length !== contributions.length ||
    !Number.isSafeInteger(totalCents) ||
    contributions.some((amount) => !Number.isSafeInteger(amount) || amount < 0) ||
    contributions.reduce((sum, amount) => sum + amount, 0) !== totalCents
  ) return []

  const creditors = []
  const debtors = []
  participants.forEach((person, index) => {
    const balance = contributions[index] - shares[index]
    if (balance > 0) creditors.push({ name: person.name, cents: balance })
    if (balance < 0) debtors.push({ name: person.name, cents: -balance })
  })

  const transfers = []
  let debtorIndex = 0
  let creditorIndex = 0
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const cents = Math.min(debtors[debtorIndex].cents, creditors[creditorIndex].cents)
    if (cents > 0) transfers.push({
      from: debtors[debtorIndex].name,
      to: creditors[creditorIndex].name,
      cents,
    })
    debtors[debtorIndex].cents -= cents
    creditors[creditorIndex].cents -= cents
    if (debtors[debtorIndex].cents === 0) debtorIndex += 1
    if (creditors[creditorIndex].cents === 0) creditorIndex += 1
  }
  return transfers
}
