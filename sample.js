(function(root){'use strict';
  const source='# 서비스 개선 회의\n\n업무: 안내문 초안 작성 | 담당: 민지 | 기한: 2026-12-08 | 상태: 미착수\n업무: 화면 오류 재현 | 담당: 준호 | 기한: 다음 주 | 상태: 진행\n\n| 업무 | 담당자 | 기한 | 상태 |\n| --- | --- | --- | --- |\n| 가상 사용자 인터뷰 질문 정리 | 미정 | 2026-12-10 | 제안 |\n| 예제 데이터 점검 | 서윤 | 2026-12-09 | 완료 |\n\n자료가 모이면 추가 인터뷰 여부를 논의하기로 했다.\n다음 회의에서 일정과 담당자를 다시 확인한다.\n';
  const api={title:'가상 서비스 개선 회의',meetingDate:'2026-12-05',source};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MeetingSample=api;
})(typeof window!=='undefined'?window:globalThis);
