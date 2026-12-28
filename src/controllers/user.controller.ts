import { Request, Response } from 'express';
import userService from '../services/user.service';
import { getAuthUser, getSingleUploadedFile, parseId } from '../utils/validation';

class UserController {
  async registration(req: Request, res: Response): Promise<void> {
    const data = await userService.registration(
      req.body,
      getSingleUploadedFile(req, 'avatar'),
    );
    res.status(201).location(`/api/users/${data.user.id}`).json(data);
  }

  async login(req: Request, res: Response): Promise<void> {
    res.json(await userService.login(req.body));
  }

  async activate(req: Request, res: Response): Promise<void> {
    res.json(await userService.activate(req.params.link));
  }

  async forgotPassword(req: Request, res: Response): Promise<void> {
    res.status(200).json(await userService.forgotPassword(req.body));
  }

  async resetPassword(req: Request, res: Response): Promise<void> {
    res.status(200).json(await userService.resetPassword(req.params.token, req.body));
  }

  async check(req: Request, res: Response): Promise<void> {
    res.json({ message: 'All correct!', user: getAuthUser(req) });
  }

  async me(req: Request, res: Response): Promise<void> {
    const actor = getAuthUser(req);
    res.json(await userService.getUser(actor.id, actor));
  }

  async list(_req: Request, res: Response): Promise<void> {
    res.json(await userService.listUsers());
  }

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await userService.getUser(parseId(req.params.id), getAuthUser(req)));
  }

  async update(req: Request, res: Response): Promise<void> {
    res.json(
      await userService.updateUser(parseId(req.params.id), req.body, getAuthUser(req)),
    );
  }

  async updateAvatar(req: Request, res: Response): Promise<void> {
    res.json(
      await userService.updateAvatar(
        parseId(req.params.id),
        getSingleUploadedFile(req, 'avatar'),
        getAuthUser(req),
      ),
    );
  }

  async remove(req: Request, res: Response): Promise<void> {
    await userService.deleteUser(parseId(req.params.id), getAuthUser(req));
    res.status(204).send();
  }
}

export default new UserController();
