import { IonChip, IonIcon, IonLabel, useIonAlert, useIonRouter, useIonToast } from '@ionic/react';
import { cloudOfflineOutline, personOutline, ribbonOutline } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/AppContext';
import { useChainedSheet } from '../../components/useChainedSheet';
import { useLiveQuery } from '../../data/db/DbContext';
import type { ReportReason } from '../../data/sync/account';
import type { Member, Vacation } from '../../domain/models';
import { sharingErrorText } from '../sharing/errors';

/** People of the vacation as chips; tapping someone else opens report / block / remove. */
export function PeopleSection({ vacation, members, iAmOwner }: { vacation: Vacation; members: Member[]; iAmOwner: boolean }) {
  const { t } = useTranslation();
  const { session, account, accountState } = useApp();
  const router = useIonRouter();
  const [alert] = useIonAlert();
  const [toast] = useIonToast();
  const { sheet, then } = useChainedSheet();
  const { data: onServer } = useLiveQuery(() => account.isOnServer(vacation.id), ['vacations', 'vacation_members'], [vacation.id, accountState.synced]);
  const me = session.userId;
  const say = (message: string, color?: string) => void toast({ message, duration: 2500, position: 'top', color });

  const reportReasons = (onPick: (r: ReportReason) => void) =>
    void sheet({
      header: t('ugc.reasonTitle'),
      buttons: [
        ...(['offensive', 'illegal', 'spam', 'other'] as const).map((r) => ({ text: t(`ugc.reason.${r}`), handler: () => onPick(r) })),
        { text: t('common.cancel'), role: 'cancel' },
      ],
    });

  const memberActions = (m: Member) => {
    const name = m.name || t('sharing.unnamed');
    void sheet({
      header: name,
      buttons: [
        {
          text: t('ugc.reportMember'),
          handler: then(() =>
            reportReasons(
              (reason) =>
                void account.report(vacation.id, { type: 'member', id: m.userId }, reason).then(
                  () => say(t('ugc.reported')),
                  (e) => say(sharingErrorText(e), 'danger')
                )
            )
          ),
        },
        {
          text: t('ugc.block'),
          role: 'destructive',
          handler: () =>
            void alert({
              header: t('ugc.blockTitle', { name }),
              message: iAmOwner ? t('ugc.blockTextOwner') : t('ugc.blockText'),
              buttons: [
                { text: t('common.cancel'), role: 'cancel' },
                {
                  text: t('ugc.block'),
                  role: 'destructive',
                  handler: () =>
                    void account.blockMember(vacation.id, m.userId).then(
                      () => {
                        say(t('ugc.blocked'));
                        if (!iAmOwner) router.push('/vacations', 'root');
                      },
                      (e) => say(sharingErrorText(e), 'danger')
                    ),
                },
              ],
            }),
        },
        ...(iAmOwner
          ? [
              {
                text: t('sharing.remove'),
                handler: () =>
                  void alert({
                    header: t('sharing.removeTitle', { name }),
                    buttons: [
                      { text: t('common.cancel'), role: 'cancel' },
                      {
                        text: t('sharing.remove'),
                        role: 'destructive',
                        handler: () => void account.removeMember(vacation.id, m.userId).catch((e) => say(sharingErrorText(e), 'danger')),
                      },
                    ],
                  }),
              },
            ]
          : []),
        { text: t('common.cancel'), role: 'cancel' },
      ],
    });
  };

  return (
    <>
      <div className="chip-row people-row" aria-label={t('vacation.people', { count: members.length })}>
        {members.map((m) => {
          const other = m.userId !== me && onServer === true;
          return (
            <IonChip key={m.userId} outline={m.userId !== me} onClick={() => other && memberActions(m)}>
              <IonIcon icon={m.role === 'owner' ? ribbonOutline : personOutline} />
              <IonLabel>
                {m.name || t('sharing.unnamed')}
                {m.userId === me && ` (${t('sharing.you')})`}
                {m.role === 'owner' && ` · ${t('sharing.owner')}`}
              </IonLabel>
            </IonChip>
          );
        })}
      </div>
      {onServer === false && (
        <p className="local-note">
          <IonIcon icon={cloudOfflineOutline} /> {t('vacation.onlyHere')}
        </p>
      )}
    </>
  );
}
