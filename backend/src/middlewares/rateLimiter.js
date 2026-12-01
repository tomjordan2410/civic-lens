let requests = {}

let rateLimiter = (req, res, next) => {
	let ip = req.ip
	let now = Date.now()

	
	if (!requests[ip]) {
		requests[ip] = {
			count: 1,
			startTime: now
		}
		return next()
	}
	
	
	if (now - requests[ip].startTime >= 10000) {
		requests[ip] = {
			count: 1,
			startTime: now
		}
	}

	
	requests[ip].count++

	
	if (requests[ip].count > 1000) {
		return res.status(429).json({
			message: "Too many requests"
		})
	}
	
	next()
}

module.exports = rateLimiter