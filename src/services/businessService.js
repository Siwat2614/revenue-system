import { callApi } from './api'
import { CREATED_BY } from '../utils/constants'

export function getBusinesses() {
  return callApi('getBusinesses')
}

export function createBusiness(businessName) {
  return callApi('createBusiness', { business_name: businessName, created_by: CREATED_BY })
}

export function updateBusiness(businessId, businessName) {
  return callApi('updateBusiness', {
    business_id: businessId,
    business_name: businessName,
    updated_by: CREATED_BY,
  })
}

export function deleteBusiness(businessId) {
  return callApi('deleteBusiness', { business_id: businessId }, { debugLabel: 'DELETE BUSINESS' })
}
