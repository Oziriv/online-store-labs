class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function parseId(rawId) {
  if (!/^\d+$/.test(String(rawId))) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validateInput(payload, rules, { partial = false } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  const errors = [];
  const data = {};
  const providedKeys = Object.keys(rules).filter((key) => payload[key] !== undefined);
  if (partial && providedKeys.length === 0) {
    errors.push('Provide at least one field to update');
  }

  for (const [field, rule] of Object.entries(rules)) {
    const value = payload[field];
    if (value === undefined) {
      if (!partial && rule.required) errors.push(`${field} is required`);
      continue;
    }
    if (rule.type === 'string') {
      if (typeof value !== 'string' || value.trim().length === 0) {
        errors.push(`${field} must be a non-empty string`);
        continue;
      }
      const normalized = value.trim();
      if (rule.maxLength && normalized.length > rule.maxLength) {
        errors.push(`${field} must be at most ${rule.maxLength} characters`);
        continue;
      }
      data[field] = normalized;
    } else if (rule.type === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        errors.push(`${field} must be a non-negative number`);
        continue;
      }
      data[field] = value;
    } else if (rule.type === 'integer') {
      if (!Number.isSafeInteger(value) || value < (rule.min ?? 0)) {
        errors.push(`${field} must be an integer >= ${rule.min ?? 0}`);
        continue;
      }
      data[field] = value;
    } else if (rule.type === 'boolean') {
      if (typeof value !== 'boolean') {
        errors.push(`${field} must be a boolean`);
        continue;
      }
      data[field] = value;
    } else if (rule.type === 'date') {
      const date = new Date(value);
      if (typeof value !== 'string' && typeof value !== 'number') {
        errors.push(`${field} must be a valid date`);
        continue;
      }
      if (Number.isNaN(date.getTime())) {
        errors.push(`${field} must be a valid date`);
        continue;
      }
      data[field] = date;
    } else if (rule.type === 'enum') {
      if (!rule.values.includes(value)) {
        errors.push(`${field} must be one of: ${rule.values.join(', ')}`);
        continue;
      }
      data[field] = value;
    }
  }

  if (errors.length > 0) throw new HttpError(400, 'Validation failed', errors);
  return data;
}

class BaseController {
  constructor({ model, entityName, rules, sanitize = (instance) => instance }) {
    this.model = model;
    this.entityName = entityName;
    this.rules = rules;
    this.sanitize = sanitize;
  }

  async list(_req, res, next) {
    try {
      const rows = await this.model.findAll({ order: [['id', 'ASC']] });
      res.json(rows.map((row) => this.sanitize(row)));
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const row = id === null ? null : await this.model.findByPk(id);
      if (!row) throw new HttpError(404, `${this.entityName} not found`);
      res.json(this.sanitize(row));
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const data = validateInput(req.body, this.rules);
      const row = await this.model.create(data);
      res.status(201).location(`${req.baseUrl}/${row.id}`).json(this.sanitize(row));
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const row = id === null ? null : await this.model.findByPk(id);
      if (!row) throw new HttpError(404, `${this.entityName} not found`);
      const data = validateInput(req.body, this.rules, { partial: true });
      await row.update(data);
      res.json(this.sanitize(row));
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const row = id === null ? null : await this.model.findByPk(id);
      if (!row) throw new HttpError(404, `${this.entityName} not found`);
      await row.destroy();
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

module.exports = { BaseController, HttpError, parseId, validateInput };
