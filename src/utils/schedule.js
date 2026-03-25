const timeStringToMinutes = (time) => {
  if (!time || typeof time !== "string") return null;
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const [, hourStr, minStr] = match;
  const hour = Number(hourStr);
  const minute = Number(minStr);
  if (Number.isNaN(hour) || Number.isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return hour * 60 + minute;
};

const doTimeRangesOverlap = (aStart, aEnd, bStart, bEnd) => {
  if (aStart == null || aEnd == null || bStart == null || bEnd == null) return false;
  return aStart < bEnd && bStart < aEnd;
};

const getDayNameFromDate = (date) => {
  const days = ["DIMANCHE", "LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI"];
  return days[date.getDay()];
};

const buildEventTimeInfo = (event) => {
  const date = event.dateHeure ? new Date(event.dateHeure) : null;
  const jourSemaine = event.jourSemaine || (date ? getDayNameFromDate(date) : null);

  let startMin = null;
  let endMin = null;
  if (event.heureDebut) {
    startMin = timeStringToMinutes(event.heureDebut);
    if (event.heureFin) {
      endMin = timeStringToMinutes(event.heureFin);
    }
  }
  if (startMin == null && date) {
    startMin = date.getHours() * 60 + date.getMinutes();
  }

  if (endMin == null && event.dureeMinutes != null && startMin != null) {
    endMin = startMin + Number(event.dureeMinutes);
  }

  return { date, jourSemaine, startMin, endMin };
};

export const checkSchedulingConflicts = async (prisma, candidate, ignoreUuid = null) => {
  const candidateInfo = buildEventTimeInfo(candidate);
  if (!candidateInfo.jourSemaine || candidateInfo.startMin == null || candidateInfo.endMin == null) {
    return null;
  }

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayStart.getDate() + 30);
  dayEnd.setHours(23, 59, 59, 999);

  if (candidateInfo.date) {
    const exactStart = new Date(candidateInfo.date);
    exactStart.setHours(0, 0, 0, 0);
    const exactEnd = new Date(candidateInfo.date);
    exactEnd.setHours(23, 59, 59, 999);
    dayStart.setTime(exactStart.getTime());
    dayEnd.setTime(exactEnd.getTime());
  }

  const baseWhere = {
    OR: [
      { jourSemaine: candidateInfo.jourSemaine },
      { dateHeure: { gte: dayStart, lte: dayEnd } },
    ],
  };

  const resourceFilters = [];
  if (candidate.classeId) resourceFilters.push({ classeId: candidate.classeId });
  if (candidate.salleId) resourceFilters.push({ salleId: candidate.salleId });
  if (candidate.professeurId) resourceFilters.push({ professeurId: candidate.professeurId });

  if (resourceFilters.length === 0) return null;

  const where = {
    AND: [baseWhere, { OR: resourceFilters }],
  };

  if (ignoreUuid) {
    where.AND.push({ uuid: { not: ignoreUuid } });
  }

  const candidates = await prisma.edtEvenement.findMany({ where });

  for (const existing of candidates) {
    const existingInfo = buildEventTimeInfo(existing);
    if (!existingInfo.startMin || !existingInfo.endMin) continue;

    if (existingInfo.date && candidateInfo.jourSemaine && existingInfo.jourSemaine !== candidateInfo.jourSemaine) {
      continue;
    }

    if (doTimeRangesOverlap(candidateInfo.startMin, candidateInfo.endMin, existingInfo.startMin, existingInfo.endMin)) {
      return {
        conflictWith: existing,
        message: `Conflit détecté avec un autre événement (${existing.type || "cours"}) le même jour / même horaire`,
      };
    }
  }

  return null;
};

export { buildEventTimeInfo, getDayNameFromDate };
