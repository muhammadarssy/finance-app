import api from '@/lib/axios'
import type { InvestAsset, InvestTransaction, Holding, PortfolioSummary, WatchlistItem, PriceAlert, DividendSummary, ApiResponse, InvestTransactionsListResponse } from '@/types'

export const investmentsService = {
  // Assets
  listAssets: () => api.get<ApiResponse<InvestAsset[]>>('/invest/assets').then(r => r.data.data),
  getAsset: (id: string) => api.get<ApiResponse<InvestAsset>>(`/invest/assets/${id}`).then(r => r.data.data),
  createAsset: (data: Partial<InvestAsset>) =>
    api.post<ApiResponse<InvestAsset>>('/invest/assets', data).then(r => r.data.data),
  updateAsset: (id: string, data: Partial<InvestAsset>) =>
    api.put<ApiResponse<InvestAsset>>(`/invest/assets/${id}`, data).then(r => r.data.data),
  deleteAsset: (id: string) => api.delete(`/invest/assets/${id}`),

  // Transactions
  listTransactions: (params?: { type?: string; assetId?: string; from?: string; to?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<InvestTransactionsListResponse>>('/invest/transactions', { params }).then(r => r.data.data),
  getTransaction: (id: string) =>
    api.get<ApiResponse<InvestTransaction>>(`/invest/transactions/${id}`).then(r => r.data.data),
  createTransaction: (data: Partial<InvestTransaction>) =>
    api.post<ApiResponse<InvestTransaction>>('/invest/transactions', data).then(r => r.data.data),
  updateTransaction: (id: string, data: Partial<InvestTransaction>) =>
    api.put<ApiResponse<InvestTransaction>>(`/invest/transactions/${id}`, data).then(r => r.data.data),
  deleteTransaction: (id: string) => api.delete(`/invest/transactions/${id}`),

  // Portfolio & Holdings
  getPortfolio: () =>
    api.get<ApiResponse<PortfolioSummary>>('/invest/portfolio/summary').then(r => r.data.data),
  listHoldings: (params?: { assetType?: string }) =>
    api.get<ApiResponse<Holding[]>>('/invest/holdings', { params }).then(r => r.data.data),
  getHolding: (assetId: string) =>
    api.get<ApiResponse<Holding>>(`/invest/holdings/${assetId}`).then(r => r.data.data),
  rebuildHoldings: () => api.post('/invest/holdings/rebuild'),

  // Watchlist
  listWatchlist: () => api.get<ApiResponse<WatchlistItem[]>>('/invest/watchlist').then(r => r.data.data),
  addWatchlist: (assetId: string) =>
    api.post<ApiResponse<WatchlistItem>>('/invest/watchlist', { assetId }).then(r => r.data.data),
  removeWatchlist: (id: string) => api.delete(`/invest/watchlist/${id}`),

  // Dividends
  getDividendSummary: (from?: string, to?: string) =>
    api.get<ApiResponse<DividendSummary>>('/invest/dividends/summary', { params: { from, to } }).then(r => r.data.data),

  // Alerts
  listAlerts: (params?: { isActive?: boolean }) =>
    api.get<ApiResponse<PriceAlert[]>>('/invest/alerts', { params }).then(r => r.data.data),
  createAlert: (data: Partial<PriceAlert>) =>
    api.post<ApiResponse<PriceAlert>>('/invest/alerts', data).then(r => r.data.data),
  updateAlert: (id: string, data: Partial<PriceAlert>) =>
    api.patch<ApiResponse<PriceAlert>>(`/invest/alerts/${id}`, data).then(r => r.data.data),
  deleteAlert: (id: string) => api.delete(`/invest/alerts/${id}`),
}
