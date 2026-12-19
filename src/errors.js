const messages = {
  'auth/invalid-credential': '이메일 또는 비밀번호를 확인해 주세요.',
  'auth/wrong-password': '이메일 또는 비밀번호를 확인해 주세요.',
  'auth/user-not-found': '이메일 또는 비밀번호를 확인해 주세요.',
  'auth/invalid-email': '이메일 형식을 확인해 주세요.',
  'auth/email-already-in-use': '가입할 수 없습니다. 기존 계정 로그인을 확인해 주세요.',
  'auth/weak-password': 'Firebase에 설정한 비밀번호 정책을 확인해 주세요.',
  'auth/password-does-not-meet-requirements': '비밀번호 정책을 충족하지 않습니다.',
  'auth/operation-not-allowed': 'Firebase에서 이메일/비밀번호 로그인을 켜 주세요.',
  'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
  'auth/too-many-requests': '요청이 많습니다. 잠시 뒤 다시 시도해 주세요.',
  'auth/missing-password': '비밀번호를 입력해 주세요.',
  'auth/user-disabled': '사용이 중지된 계정입니다. 관리자에게 문의해 주세요.',
  'auth/requires-recent-login': '보안을 위해 다시 로그인한 뒤 시도해 주세요.',
  'permission-denied': '데이터 권한을 확인해 주세요. Firestore Rules와 UID를 확인합니다.',
  'unavailable': '서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.',
  'deadline-exceeded': '서버 응답이 늦습니다. 잠시 뒤 다시 시도해 주세요.',
  'failed-precondition': 'Firestore 색인(index)이 필요합니다. Firebase 콘솔을 확인해 주세요.',
}

// error가 없거나 code가 없는 일반 Error여도 화면이 깨지지 않게 처리
export function errorMessage(error) {
  const code = error?.code
  return messages[code] || `요청을 처리하지 못했습니다. (${code || 'unknown'})`
}
