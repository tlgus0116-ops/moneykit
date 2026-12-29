import { Notification } from '@apps-in-toss/web-framework';
import { Button } from '@toss/tds-mobile';
import { useEffect, useRef, useState } from 'react';

const TEMPLATE_CODE = 'janghakkit-new-notice';

function supported(): boolean {
  try {
    return Notification.requestAgreement.isSupported();
  } catch {
    return false;
  }
}

type Status = 'idle' | 'pending' | 'agreed' | 'rejected' | 'error';

const MESSAGE: Record<Status, string> = {
  idle: '새로 올라온 장학금·봉사·대외활동을 매주 월요일 오전 10시에 알려드려요.',
  pending: '동의 화면을 여는 중이에요.',
  agreed: '알림을 신청했어요. 매주 월요일 오전 10시에 알려드려요.',
  rejected: '알림에 동의하지 않았어요.',
  error: '알림을 신청하지 못했어요. 잠시 후 다시 시도해 주세요.',
};

export default function AlarmButton() {
  const [status, setStatus] = useState<Status>('idle');
  const cleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanup.current?.(), []);

  if (!supported()) return null;

  const finish = (next: Status) => {
    setStatus(next);
    cleanup.current?.();
    cleanup.current = null;
  };

  const request = () => {
    cleanup.current?.();
    setStatus('pending');
    try {
      cleanup.current = Notification.requestAgreement({
        options: { templateCode: TEMPLATE_CODE },
        onEvent: ({ type }) => finish(type === 'agreementRejected' ? 'rejected' : 'agreed'),
        onError: () => finish('error'),
      });
    } catch {
      finish('error');
    }
  };

  return (
    <div className="card">
      <Button
        display="block"
        variant="weak"
        size="medium"
        disabled={status === 'pending' || status === 'agreed'}
        onClick={request}
      >
        새 공고 알림 받기
      </Button>
      <p className="summary">{MESSAGE[status]}</p>
    </div>
  );
}
