import { callApi } from './api'
import { CREATED_BY } from '../utils/constants'

export function getDashboard(businessId) {
  return callApi('getDashboard', { business_id: businessId })
}

export function getTransactions(businessId, filters = {}) {
  return callApi('getTransactions', { business_id: businessId, ...filters })
}

export function getTransaction(businessId, transactionId) {
  return callApi('getTransaction', { business_id: businessId, transaction_id: transactionId })
}

export function createCashTransaction(businessId, payload) {
  return callApi('createCashTransaction', {
    business_id: businessId,
    ...payload,
    created_by: CREATED_BY,
  })
}

export function createTransferTransaction(businessId, payload) {
  return callApi('createTransferTransaction', {
    business_id: businessId,
    ...payload,
    created_by: CREATED_BY,
  })
}

export function getMonthlySummary(businessId, year, month) {
  return callApi('getMonthlySummary', { business_id: businessId, year, month })
}
