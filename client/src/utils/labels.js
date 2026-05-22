export function baseTeamLabel(team) {
  if (team === 'RED') return 'الأحمر';
  if (team === 'BLUE') return 'الأزرق';
  return 'غير محدد';
}

export function teamLabel(team, teamNames) {
  const customName = String(teamNames?.[team] || '').trim();

  if (customName) return customName;

  return baseTeamLabel(team);
}

export function fullTeamLabel(team, teamNames) {
  const customName = String(teamNames?.[team] || '').trim();

  if (customName) return customName;
  if (team === 'RED') return 'الفريق الأحمر';
  if (team === 'BLUE') return 'الفريق الأزرق';
  return 'غير محدد';
}

export function roleLabel(role) {
  if (role === 'SPYMASTER') return 'ليدر الفريق ';
  if (role === 'AGENT') return 'التيم';
  return 'لم يختر';
}

export function statusLabel(status) {
  if (status === 'WAITING') return 'في الانتظار';
  if (status === 'PLAYING') return 'اللعبة جارية';
  if (status === 'FINISHED') return 'انتهت اللعبة';
  return status;
}
