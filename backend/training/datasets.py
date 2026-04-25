"""
Dataset loaders for SHNN training engine.
Downloads and prepares standard datasets with proper transforms.
"""

import torch
from torch.utils.data import DataLoader
import torchvision
import torchvision.transforms as T


def get_dataloaders(
    dataset_name: str = "cifar10",
    batch_size: int = 64,
    num_workers: int = 2,
    data_dir: str = "./data",
) -> tuple[DataLoader, DataLoader, int]:
    """
    Create train and validation DataLoaders.

    Returns: (train_loader, val_loader, num_classes)
    """
    dataset_name = dataset_name.lower().strip()

    if dataset_name == "cifar10":
        transform_train = T.Compose([
            T.RandomCrop(32, padding=4),
            T.RandomHorizontalFlip(),
            T.ToTensor(),
            T.Normalize((0.4914, 0.4822, 0.4465), (0.2470, 0.2435, 0.2616)),
        ])
        transform_val = T.Compose([
            T.ToTensor(),
            T.Normalize((0.4914, 0.4822, 0.4465), (0.2470, 0.2435, 0.2616)),
        ])
        train_set = torchvision.datasets.CIFAR10(
            root=data_dir, train=True, download=True, transform=transform_train,
        )
        val_set = torchvision.datasets.CIFAR10(
            root=data_dir, train=False, download=True, transform=transform_val,
        )
        num_classes = 10

    elif dataset_name == "cifar100":
        transform_train = T.Compose([
            T.RandomCrop(32, padding=4),
            T.RandomHorizontalFlip(),
            T.ToTensor(),
            T.Normalize((0.5071, 0.4867, 0.4408), (0.2675, 0.2565, 0.2761)),
        ])
        transform_val = T.Compose([
            T.ToTensor(),
            T.Normalize((0.5071, 0.4867, 0.4408), (0.2675, 0.2565, 0.2761)),
        ])
        train_set = torchvision.datasets.CIFAR100(
            root=data_dir, train=True, download=True, transform=transform_train,
        )
        val_set = torchvision.datasets.CIFAR100(
            root=data_dir, train=False, download=True, transform=transform_val,
        )
        num_classes = 100

    elif dataset_name == "mnist":
        transform = T.Compose([
            T.Grayscale(num_output_channels=3),  # Convert to 3-channel for model compat
            T.Resize(32),
            T.ToTensor(),
            T.Normalize((0.1307,) * 3, (0.3081,) * 3),
        ])
        train_set = torchvision.datasets.MNIST(
            root=data_dir, train=True, download=True, transform=transform,
        )
        val_set = torchvision.datasets.MNIST(
            root=data_dir, train=False, download=True, transform=transform,
        )
        num_classes = 10

    else:
        raise ValueError(f"Unknown dataset: {dataset_name}. Use: cifar10, cifar100, mnist")

    train_loader = DataLoader(
        train_set, batch_size=batch_size, shuffle=True,
        num_workers=num_workers, pin_memory=torch.cuda.is_available(),
    )
    val_loader = DataLoader(
        val_set, batch_size=batch_size, shuffle=False,
        num_workers=num_workers, pin_memory=torch.cuda.is_available(),
    )

    return train_loader, val_loader, num_classes
