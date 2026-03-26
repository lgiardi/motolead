import { getSupabaseServiceClient } from '~/server/utils/supabase'

/** Debug: verifica i dati test_ride dalla tabella moto_concessionari */
export default defineEventHandler(async () => {
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('moto_concessionari')
    .select('id, moto_id, concessionario_id, test_ride, stato_consegna')
    .limit(50)

  if (error) {
    return {
      ok: false,
      error: error.message,
      hint: error.hint,
      code: error.code
    }
  }

  const stats = {
    total: data?.length ?? 0,
    test_ride_true: data?.filter(r => r.test_ride === true || r.test_ride === 'true').length ?? 0,
    test_ride_false: data?.filter(r => r.test_ride === false || r.test_ride === 'false').length ?? 0,
    test_ride_null: data?.filter(r => r.test_ride === null || r.test_ride === undefined).length ?? 0,
    test_ride_other: data?.filter(r => {
      const v = r.test_ride
      return v !== true && v !== false && v !== 'true' && v !== 'false' && v != null
    }).length ?? 0
  }

  return {
    ok: true,
    stats,
    sample: data?.slice(0, 10).map(r => ({
      id: r.id,
      moto_id: r.moto_id,
      test_ride: r.test_ride,
      test_ride_type: typeof r.test_ride,
      stato_consegna: r.stato_consegna
    }))
  }
})
