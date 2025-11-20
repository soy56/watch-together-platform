exports.requirePremium = (req, res, next) => {
  if (!req.user || !req.user.isPremiumActive()) {
    return res.status(403).json({ 
      success: false, 
      message: 'Premium account required',
      upgradeUrl: '/upgrade'
    });
  }
  next();
};