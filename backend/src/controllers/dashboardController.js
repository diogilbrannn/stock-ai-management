const restockService = require('../services/restockService');

function createDashboardController(store, getNow = () => new Date()) {
  return {
    dashboard(req, res, next) {
      try {
        const result = restockService.buildDashboardSummary(store, getNow());
        res.status(200).json({
          success: true,
          data: result
        });
      } catch (err) {
        next(err);
      }
    },

    recommendations(req, res, next) {
      try {
        const items = restockService.buildRestockRecommendations(store, getNow());
        res.status(200).json({
          success: true,
          data: {
            items,
            keterangan: 'Rekomendasi berbasis aturan dan histori transaksi, bukan model machine learning.'
          }
        });
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createDashboardController };
