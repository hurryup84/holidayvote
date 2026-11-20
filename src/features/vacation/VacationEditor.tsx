import { IonButton, IonItem, IonList, IonListHeader, IonToggle, useIonToast } from '@ionic/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/AppContext';
import type { Vacation } from '../../domain/models';
import { VacationFields, toForm, type VacationForm } from '../vacations/VacationFields';
import { fieldOn } from './fields';

const FIELDS = [
  { key: 'price', label: 'fields.price' },
  { key: 'bedrooms', label: 'fields.bedrooms' },
  { key: 'beds', label: 'fields.beds' },
  { key: 'bathrooms', label: 'fields.bathrooms' },
  { key: 'has_pool', label: 'fields.has_pool' },
  { key: 'address', label: 'fields.address' },
  { key: 'description', label: 'fields.description' },
] as const;

/** Owner only: edit name, place, dates, description and which house details are shown – inline, not in a modal. */
export function VacationEditor({ vacation, onDone }: { vacation: Vacation; onDone(): void }) {
  const { t } = useTranslation();
  const { repos } = useApp();
  const [toast] = useIonToast();
  const [form, setForm] = useState<VacationForm>(() => toForm(vacation));
  const [fields, setFields] = useState(vacation.settings.fields);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim() || saving) return;
    setSaving(true);
    try {
      await repos.vacations.update(vacation.id, {
        name: form.name,
        destination: form.destination || null,
        description: form.description || null,
        startDate: form.startDate || null,
        endDate: form.endDate && (!form.startDate || form.endDate >= form.startDate) ? form.endDate : null,
      });
      await repos.vacations.updateSettings(vacation.id, { fields });
      onDone();
    } catch {
      void toast({ message: t('property.saveFailed'), duration: 3000, position: 'top', color: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="vacation-edit-inline" data-testid="vacation-edit-inline">
      <IonListHeader>{t('vacation.edit')}</IonListHeader>
      <VacationFields value={form} onChange={setForm} />

      <IonList inset>
        <IonListHeader>{t('vacation.fields')}</IonListHeader>
        {FIELDS.map((f) => (
          <IonItem key={f.key}>
            <IonToggle checked={fieldOn({ fields }, f.key)} onIonChange={(e) => setFields({ ...fields, [f.key]: e.detail.checked })}>
              {t(f.label)}
            </IonToggle>
          </IonItem>
        ))}
      </IonList>
      <p className="list-footer">{t('vacation.fieldsHint')}</p>

      <div className="vacation-edit-actions">
        <IonButton fill="clear" color="medium" disabled={saving} onClick={onDone}>
          {t('common.cancel')}
        </IonButton>
        <IonButton strong disabled={!form.name.trim() || saving} onClick={() => void save()}>
          {t('common.save')}
        </IonButton>
      </div>
    </div>
  );
}
