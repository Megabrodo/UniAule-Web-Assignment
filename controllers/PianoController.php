<?php
class PianoController {
    private $repository;

    public function __construct(PianoRepository $repository) {
        $this->repository = $repository;
    }

    public function index() {
        ResponseHelper::json($this->repository->getAll());
    }
}
